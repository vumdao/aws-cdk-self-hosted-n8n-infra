import path from 'path';
import * as dotenv from 'dotenv';

/**
 * Configure dotenv to read from the .env file
 */
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

/**
 * Returns environment variables
 */
export const getConfig = () => ({
  CDK_DEFAULT_ACCOUNT: process.env.CDK_DEFAULT_ACCOUNT || '',
  CDK_DEFAULT_REGION: process.env.CDK_DEFAULT_REGION || '',
  HOSTED_ZONE_NAME: process.env.HOSTED_ZONE_NAME || '',
  HOSTED_ZONE_ID: process.env.HOSTED_ZONE_ID || '',
});

export const config = getConfig();
