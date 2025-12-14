import { Environment } from 'aws-cdk-lib';
import { getConfig } from './config';
import { DEV_ENV_STAGE, DEV_ENV_TAG } from './constants';

const config = getConfig();

export interface EnvironmentConfig extends Environment {
  pattern: string;
  envTag: string;
  stage: string;
  owner: string;
}

export const devEnv: EnvironmentConfig = {
  pattern: 'sin',
  envTag: DEV_ENV_TAG,
  stage: DEV_ENV_STAGE,
  account: config.CDK_DEFAULT_ACCOUNT,
  region: config.CDK_DEFAULT_REGION,
  owner: 'development',
};
