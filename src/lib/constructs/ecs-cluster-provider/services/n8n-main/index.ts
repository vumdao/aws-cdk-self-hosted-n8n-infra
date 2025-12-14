import { CpuArchitecture } from 'aws-cdk-lib/aws-ecs';
import { Duration } from 'aws-cdk-lib/core';
import { config } from '../../../../shared/config';
import { ECS_CAPACITY_TYPE, EcsServiceProps } from '../../utils/utils';

export const N8N_MAIN_SERVICE: EcsServiceProps = {
  serviceName: 'n8n-main-service',
  onlineRegistry: 'n8nio/n8n:2.0.2',
  portMappings: [{ name: 'n8n-main-service', containerPort: 5678 }],
  healthCheck: {
    command: ['CMD-SHELL', 'wget --spider -q http://localhost:5678/healthz || exit 1'],
    startPeriod: Duration.seconds(60),
  },
  serviceReplicas: 1,
  scalingCapacity: {
    enable: true,
    minCapacity: 1,
    maxCapacity: 3,
    cputargetValue: 70,
    memorytargetValue: 70,
  },
  cpuArchitecture: CpuArchitecture.ARM64,
  targetGroup: { port: 5678, healthCheckPath: '/healthz' },
  capacityProvider: ECS_CAPACITY_TYPE.FARGATE_SPOT,
  environment: {
    N8N_HOST: `n8n.${config.HOSTED_ZONE_NAME}`,
    N8N_LOG_LEVEL: 'debug',
    N8N_PORT: '5678',
    N8N_CONFIG_PROXY_HOPS: '1',
    N8N_CONFIG_TRUST_PROXY: 'true',
    N8N_RUNNERS_ENABLED: 'true',
    N8N_SECURITY_RESTRICTED_MODE: 'false',
    N8N_ENCRYPTION_KEY: 'randomEncryptionKey',
    N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS: 'true',
    N8N_RELEASE_DATE: '2025-12-14T10:00:00Z',
    EXECUTIONS_MODE: 'queue',
    GENERIC_TIMEZONE: 'Asia/Ho_Chi_Minh',
    WEBHOOK_URL: `https://n8n.${config.HOSTED_ZONE_NAME}`,
    DB_TYPE: 'postgresdb',
    DB_POSTGRESDB_SSL_REJECT_UNAUTHORIZED: 'false',
    N8N_QUEUE_BULLMQ_ENABLED: 'true',
  },
};
