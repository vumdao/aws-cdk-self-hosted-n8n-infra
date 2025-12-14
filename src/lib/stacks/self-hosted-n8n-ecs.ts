import { Aspects, Stack, StackProps } from 'aws-cdk-lib';
import { AwsSolutionsChecks, NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { CreateEcsClusterProvider } from '../constructs/ecs-cluster-provider/ecs-cluster-provider';
import { N8NElasticacheRedis } from '../constructs/elasticache';
import { N8NRDSPostgres } from '../constructs/rds';
import { CoreVpcNetwork } from '../constructs/vpc';
import { EnvironmentConfig } from '../shared';
import { NagPackSuppressions } from './nag-suppressions';

export class SelfHostedN8nEcsStack extends Stack {
  constructor(scope: Construct, id: string, reg: EnvironmentConfig, props?: StackProps) {
    super(scope, id, props);

    const { vpc } = new CoreVpcNetwork(this, 'CoreVpcNetwork', reg);

    const { redisCacheEndpoint, redisCacheSg } = new N8NElasticacheRedis(this, 'N8NElasticacheRedis', {
      vpc,
      reg,
    });

    const { databaseInstance, databaseSecret, databaseName, databaseUser } = new N8NRDSPostgres(this, 'N8NRDSPostgres', {
      vpc,
      reg,
    });

    new CreateEcsClusterProvider(this, 'CreateEcsClusterProvider', {
      vpc,
      reg,
      databaseInstance,
      databaseSecret,
      databaseName,
      databaseUser,
      redisCacheEndpoint,
      redisCacheSg,
    });

    Aspects.of(this).add(new AwsSolutionsChecks());

    NagSuppressions.addResourceSuppressions(this, NagPackSuppressions, true);
  }
}
