import { Duration } from 'aws-cdk-lib';
import { CpuArchitecture } from 'aws-cdk-lib/aws-ecs';
import { ECS_CAPACITY_TYPE, EcsServiceProps } from '../../utils/utils';

export const N8N_WORKER_SERVICE: EcsServiceProps = {
  serviceName: 'n8n-worker-service',
  onlineRegistry: 'n8nio/n8n:2.0.2',
  portMappings: [{ name: 'n8n-worker-service', containerPort: 5679 }],
  serviceReplicas: 1,
  healthCheck: {
    command: ['CMD-SHELL', 'wget --spider -q http://localhost:5679/healthz || exit 1'],
    startPeriod: Duration.seconds(60),
  },
  scalingCapacity: {
    enable: true,
    minCapacity: 1,
    maxCapacity: 3,
    cputargetValue: 70,
    memorytargetValue: 70,
  },
  cpuArchitecture: CpuArchitecture.ARM64,
  capacityProvider: ECS_CAPACITY_TYPE.FARGATE_SPOT,
  command: ['worker', '--concurrency=100'],
  environment: {
    EXECUTIONS_MODE: 'queue',
    DB_TYPE: 'postgresdb',
    DB_POSTGRESDB_SSL_REJECT_UNAUTHORIZED: 'false',
    N8N_QUEUE_BULLMQ_ENABLED: 'true',
    N8N_RUNNERS_ENABLED: 'true',
    N8N_SECURITY_RESTRICTED_MODE: 'false',
    N8N_ENCRYPTION_KEY: 'randomEncryptionKey',
    N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS: 'true',
    GENERIC_TIMEZONE: 'Asia/Ho_Chi_Minh',
  },
};
