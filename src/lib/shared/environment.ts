import { Environment } from 'aws-cdk-lib';
import { DEV_ENV_STAGE, DEV_ENV_TAG } from './constants';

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
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: 'ap-southeast-1',
  owner: 'development',
};
