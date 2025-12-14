import { Duration } from 'aws-cdk-lib';
import { IVpc, Port, SecurityGroup } from 'aws-cdk-lib/aws-ec2';
import { Cluster, Secret } from 'aws-cdk-lib/aws-ecs';
import { ApplicationProtocol, Protocol } from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { ManagedPolicy, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { DatabaseInstance } from 'aws-cdk-lib/aws-rds';
import * as secretmanager from 'aws-cdk-lib/aws-secretsmanager';
import { HttpNamespace } from 'aws-cdk-lib/aws-servicediscovery';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../shared';
import { N8N_MAIN_SERVICE } from './services/n8n-main';
import { N8N_WORKER_SERVICE } from './services/n8n-worker';
import { CreateApplicationLoadBalancer } from './utils/alb';
import { CreateEcsFargateService } from './utils/fargate-service';

interface EcsClusterProviderProps {
  vpc: IVpc;
  reg: EnvironmentConfig;
  databaseSecret: secretmanager.Secret;
  databaseInstance: DatabaseInstance;
  databaseName: string;
  databaseUser: string;
  redisCacheEndpoint: string;
  redisCacheSg: SecurityGroup;
}

export class CreateEcsClusterProvider extends Construct {
  constructor(scope: Construct, id: string, props: EcsClusterProviderProps) {
    super(scope, id);

    const { vpc, reg, databaseSecret, databaseInstance, databaseName, databaseUser, redisCacheEndpoint, redisCacheSg } =
      props;

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n`;

    const n8nDatabaseSecret = new secretmanager.Secret(this, `${prefix}-db-secret`, {
      secretName: `${prefix}-db-connection-string`,
      description: 'Connection string for N8N Postgres database',
      secretObjectValue: {
        DB_POSTGRESDB_PASSWORD: databaseSecret.secretValueFromJson('password'),
      },
    });

    const cluster = new Cluster(this, `${prefix}-cluster`, {
      vpc,
      clusterName: `${prefix}-cluster`,
    });

    // ECS Security Group
    const ecsSg = new SecurityGroup(this, `${prefix}-ecs-sg`, {
      securityGroupName: `${prefix}-ecs-sg`,
      vpc,
      allowAllOutbound: false,
    });
    ecsSg.addIngressRule(ecsSg, Port.allTcp(), 'Allow traffic within the security group');
    databaseInstance.connections.allowFrom(ecsSg, Port.tcp(5432), 'Allow ECS cluster to connect to RDS instance');
    redisCacheSg.addIngressRule(ecsSg, Port.tcp(6379), 'Allow ECS cluster to connect to Redis cache');

    // This role allows Amazon ECS to use other AWS services on your behalf.
    const ecsExecutionRole = new Role(this, `${prefix}EcsExecutionRole`, {
      roleName: `${prefix}-ecs-execution-role`,
      assumedBy: new ServicePrincipal('ecs-tasks.amazonaws.com'),
      managedPolicies: [ManagedPolicy.fromAwsManagedPolicyName('service-role/AmazonECSTaskExecutionRolePolicy')],
    });

    // Create Cloud Map Namespace for service discovery
    const cloudMapNameSpace = new HttpNamespace(this, `${prefix}HttpNamespace`, {
      name: 'n8n.api.internal',
      description: 'Service discovery namespace for N8N services',
    });

    // Create Application Load Balancer
    const alb = new CreateApplicationLoadBalancer(this, `${prefix}-ecs-alb`, {
      vpc,
      reg,
    });

    // Create fargate services and add them to the ALB listener if any
    [N8N_MAIN_SERVICE, N8N_WORKER_SERVICE].forEach((service) => {
      const ecsServiceSg = new SecurityGroup(this, `${prefix}-${service.serviceName}-sg`, {
        securityGroupName: `${prefix}-${service.serviceName}-sg`,
        vpc,
      });

      const { ecsService } = new CreateEcsFargateService(this, `${prefix}-${service.serviceName}-fargate-service`, reg, {
        ...service,
        ecsExecutionRole,
        cluster,
        securityGroups: [ecsSg, ecsServiceSg],
        namespace: cloudMapNameSpace.namespaceArn,
        environment: {
          ...service.environment,
          QUEUE_BULL_REDIS_HOST: redisCacheEndpoint,
          QUEUE_BULL_REDIS_PORT: '6379',
          DB_POSTGRESDB_HOST: databaseInstance.dbInstanceEndpointAddress,
          DB_POSTGRESDB_PORT: databaseInstance.dbInstanceEndpointPort,
          DB_POSTGRESDB_DATABASE: databaseName,
          DB_POSTGRESDB_USER: databaseUser,
        },
        secrets: {
          DB_POSTGRESDB_PASSWORD: Secret.fromSecretsManager(n8nDatabaseSecret, 'DB_POSTGRESDB_PASSWORD'),
        },
      });

      if (service.targetGroup) {
        alb.httpsListener.addTargets(`${prefix}-ecs-target-${service.serviceName}-${service.targetGroup.port}`, {
          port: service.targetGroup.port,
          protocol: ApplicationProtocol.HTTP,
          targets: [ecsService],
          healthCheck: {
            protocol: Protocol.HTTP,
            path: service.targetGroup.healthCheckPath ? service.targetGroup.healthCheckPath : '/',
            interval: Duration.seconds(10),
            timeout: Duration.seconds(5),
            healthyThresholdCount: 2,
            unhealthyThresholdCount: 2,
            healthyHttpCodes: '200',
          },
          deregistrationDelay: Duration.seconds(30),
        });
        ecsServiceSg.addIngressRule(
          alb.albSg,
          Port.tcp(service.targetGroup.port),
          `Allow traffic from ALB to ${service.serviceName} on port ${service.targetGroup.port}`,
        );
      }
    });
  }
}
