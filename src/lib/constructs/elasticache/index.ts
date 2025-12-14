import { IVpc, SecurityGroup } from 'aws-cdk-lib/aws-ec2';
import { CfnCacheCluster, CfnSubnetGroup } from 'aws-cdk-lib/aws-elasticache';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../shared';

interface N8NElasticacheRedisProps {
  vpc: IVpc;
  reg: EnvironmentConfig;
}

export class N8NElasticacheRedis extends Construct {
  redisCacheEndpoint: string;
  redisCacheSg: SecurityGroup;
  constructor(scope: Construct, id: string, props: N8NElasticacheRedisProps) {
    super(scope, id);

    const { vpc, reg } = props;

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n-elasticache`;

    this.redisCacheSg = new SecurityGroup(this, 'N8NElasticacheRedisSg', {
      securityGroupName: `${prefix}-redis-sg`,
      vpc,
      description: 'Security group for N8N Redis cache',
    });

    const redisCacheNode = new CfnCacheCluster(this, `${prefix}-redis`, {
      clusterName: `${prefix}-redis`,
      numCacheNodes: 1,
      engine: 'redis',
      engineVersion: '7.1',
      cacheNodeType: 'cache.t4g.micro',
      vpcSecurityGroupIds: [this.redisCacheSg.securityGroupId],
      cacheSubnetGroupName: new CfnSubnetGroup(this, `${prefix}-subnet-group`, {
        description: 'Subnet group for N8N Redis cache',
        subnetIds: vpc.privateSubnets.map((subnet) => subnet.subnetId),
      }).ref,
    });
    this.redisCacheEndpoint = redisCacheNode.attrRedisEndpointAddress;
  }
}
