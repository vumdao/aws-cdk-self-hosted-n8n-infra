import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Repository, TagStatus } from 'aws-cdk-lib/aws-ecr';
import {
  AwsLogDriver,
  ContainerImage,
  CpuArchitecture,
  FargateService,
  FargateTaskDefinition,
  OperatingSystemFamily,
} from 'aws-cdk-lib/aws-ecs';
import { PolicyStatement, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../../shared';
import { ECS_CAPACITY_TYPE, EcsServiceProps } from './utils';

export class CreateEcsFargateService extends Construct {
  ecsService: FargateService;
  constructor(scope: Construct, id: string, reg: EnvironmentConfig, props: EcsServiceProps) {
    super(scope, id);

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n`;

    /**
     * Elastic Container Registry
     */
    let containerImage: ContainerImage;
    if (props.ecrRepositoryName) {
      // Create ECR repository
      new Repository(this, `${id}-${props.ecrRepositoryName}-repository`, {
        repositoryName: props.ecrRepositoryName,
        removalPolicy: RemovalPolicy.DESTROY,
        emptyOnDelete: true,
        imageScanOnPush: true,
        lifecycleRules: [
          {
            maxImageCount: 10,
            tagStatus: TagStatus.UNTAGGED,
          },
        ],
      });
      containerImage = ContainerImage.fromEcrRepository(
        Repository.fromRepositoryName(this, `${id}${props.ecrRepositoryName}`, props.ecrRepositoryName),
        props.imageTag || 'latest',
      );
    } else {
      // Use image from online registry
      containerImage = ContainerImage.fromRegistry(props.onlineRegistry!);
    }

    // This role allows your application code (on the container) to use other AWS services
    const taskRole = new Role(this, `${id}-task-role`, {
      roleName: `${prefix}-${props.serviceName}-ecs-task-role`,
      assumedBy: new ServicePrincipal('ecs-tasks.amazonaws.com'),
    });

    // Allow ECS tasks to create log groups for container logging
    taskRole.addToPolicy(
      new PolicyStatement({
        actions: ['logs:CreateLogGroup'],
        resources: ['*'],
      }),
    );

    if (props.taskRolePolicys) {
      props.taskRolePolicys.forEach((policy: PolicyStatement) => {
        taskRole.addToPolicy(policy);
      });
    }

    // Create log group to store logs of the ECS service
    const logGroup = new LogGroup(this, `${id}-log-group`, {
      logGroupName: id,
      retention: RetentionDays.ONE_WEEK,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    /**
     * Create task definition.
     */
    const taskDefinition = new FargateTaskDefinition(this, `${id}-task-definition`, {
      family: `${prefix}-${props.serviceName}`,
      executionRole: props.ecsExecutionRole,
      taskRole: taskRole,
      cpu: props.cpu || 256,
      memoryLimitMiB: props.memoryLimitMiB || 512,
      runtimePlatform: {
        operatingSystemFamily: OperatingSystemFamily.LINUX,
        cpuArchitecture: props.cpuArchitecture || CpuArchitecture.X86_64,
      },
    });

    taskDefinition.addContainer(`${id}-container`, {
      image: containerImage,
      containerName: props.serviceName,
      portMappings: props.portMappings,
      environment: props.environment,
      logging: new AwsLogDriver({
        streamPrefix: props.serviceName,
        logGroup: logGroup,
      }),
      command: props.command || undefined,
      healthCheck: props.healthCheck || undefined,
      secrets: props.secrets || undefined,
    });

    // Create ECS service
    this.ecsService = new FargateService(this, `${id}-service`, {
      cluster: props.cluster!,
      taskDefinition,
      serviceName: `${prefix}-${props.serviceName}`,
      desiredCount: props.serviceReplicas || 1,
      minHealthyPercent: props.minHealthyPercent ?? 50,
      securityGroups: props.securityGroups,
      capacityProviderStrategies: [
        {
          capacityProvider: props.capacityProvider || ECS_CAPACITY_TYPE.FARGATE,
          weight: 1,
        },
      ],
      serviceConnectConfiguration: {
        services: [
          {
            portMappingName: props.portMappings![0].name!,
            dnsName: props.serviceName,
            port: props.portMappings![0].containerPort,
          },
        ],
        namespace: props.namespace,
      },
      enableExecuteCommand: true,
    });

    if (props.scalingCapacity?.enable) {
      const scaling = this.ecsService.autoScaleTaskCount({
        minCapacity: props.scalingCapacity.minCapacity || 1,
        maxCapacity: props.scalingCapacity.maxCapacity || 2,
      });
      if (props.scalingCapacity.cputargetValue) {
        scaling.scaleOnCpuUtilization('CpuScaling', {
          targetUtilizationPercent: props.scalingCapacity.cputargetValue,
          scaleInCooldown: props.scalingCapacity.scaleInCooldown || Duration.seconds(60),
          scaleOutCooldown: props.scalingCapacity.scaleOutCooldown || Duration.seconds(60),
        });
      }

      if (props.scalingCapacity.memorytargetValue) {
        scaling.scaleOnMemoryUtilization('MemoryScaling', {
          targetUtilizationPercent: props.scalingCapacity.memorytargetValue,
          scaleInCooldown: props.scalingCapacity.scaleInCooldown || Duration.seconds(60),
          scaleOutCooldown: props.scalingCapacity.scaleOutCooldown || Duration.seconds(60),
        });
      }
    }
  }
}
