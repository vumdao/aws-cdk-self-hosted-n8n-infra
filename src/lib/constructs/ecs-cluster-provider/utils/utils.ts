import { Duration } from 'aws-cdk-lib';
import { IVpc, SecurityGroup } from 'aws-cdk-lib/aws-ec2';
import { Cluster, CpuArchitecture, HealthCheck, PortMapping, Secret } from 'aws-cdk-lib/aws-ecs';
import { PolicyStatement, Role } from 'aws-cdk-lib/aws-iam';
import { EnvironmentConfig } from '../../../shared';

export enum ECS_CAPACITY_TYPE {
  EC2 = 'EC2',
  FARGATE = 'FARGATE',
  FARGATE_SPOT = 'FARGATE_SPOT',
}

export interface ScalingCapacity {
  /**
   * Enable autoscaling
   * @default false
   */
  enable?: boolean;

  /**
   * The minimum number of tasks to run
   * @default 1
   */
  minCapacity?: number;

  /**
   * The maximum number of tasks to run
   */
  maxCapacity: number;

  /**
   * The target value for CPU utilization across all tasks in the service.
   */
  cputargetValue?: number;

  /**
   * The target value for memory utilization across all tasks in the service.
   */
  memorytargetValue?: number;

  /**
   * The cooldown period for the service to scale in
   */
  scaleInCooldown?: Duration;

  /**
   * The cooldown period for the service to scale out
   */
  scaleOutCooldown?: Duration;
}

export interface EcsServiceProps {
  /**
   * Cloudmap namespace
   */
  namespace?: string;

  /**
   * Service name.
   */
  serviceName: string;

  /**
   * ECS cluster
   */
  cluster?: Cluster;

  /**
   * ECS execution role. The role will be used to retrieve container images from ECR and create CloudWatch log groups.
   */
  ecsExecutionRole?: Role;

  /**
   * Task role policies which will be attached to the task role.
   * This role allows your application code (on the container) to use other AWS services
   */
  taskRolePolicys?: PolicyStatement[];

  /**
   * Container Architecture (X86_64, ARM64)
   */
  cpuArchitecture?: CpuArchitecture;

  /**
   * The number of cpu units used by the task
   */
  cpu?: number;

  /**
   * The amount (in MiB) of memory used by the task.
   */
  memoryLimitMiB?: number;

  /**
   * The environment variables to pass to the container
   */
  environment?: { [key: string]: string };

  /**
   * Image tag of ECR repo of the service
   */
  imageTag?: string;

  /**
   * Service health check
   */
  healthCheck?: HealthCheck;

  /**
   * The minimum number of tasks, specified as a percentage of
   * the Amazon ECS service's DesiredCount value, that must
   * continue to run and remain healthy during a deployment.
   * @default 50
   */
  minHealthyPercent?: number;

  /**
   * Port mapping
   */
  portMappings?: PortMapping[];

  /**
   * Security group
   */
  ecsSg?: SecurityGroup;

  /**
   * Security group
   */
  securityGroups?: SecurityGroup[];

  /**
   * The desired number of instantiations of the task definition to keep running on the service.
   */
  serviceReplicas?: number;

  /**
   * Allow FARAGATE_SPOT capacity provider
   */
  capacityProvider?: string;

  /**
   * Reference an image on DockerHub or another online registry.
   * Only one of ecrRepositoryName or onlineRegistry is used. If both are provided, ecrRepositoryName is used.
   */
  onlineRegistry?: string;

  /**
   * Use existing ECR repository name
   */
  ecrRepositoryName?: string;

  /**
   * Service connect
   */
  enableServiceConnect?: boolean;

  /**
   * The secrets to pass to the container as environment variables
   * https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html
   */
  secrets?: {
    [key: string]: Secret;
  };

  /**
   * The command that is passed to the container
   */
  command?: string[];

  /**
   * Target groups which created for loadbalancer
   */
  targetGroup?: { port: number; healthCheckPath: string };

  /**
   * Autoscaling
   * @default false Disable
   */
  scalingCapacity?: ScalingCapacity;
}

export interface EcsBlueprintsServiceProps extends EcsServiceProps {}

export interface EcsBlueprintsProps {
  reg: EnvironmentConfig;
  ecsVpc: IVpc;
  ecsSg: SecurityGroup;
}
