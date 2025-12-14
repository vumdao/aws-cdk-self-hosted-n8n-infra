import {
  GatewayVpcEndpointAwsService,
  SubnetType,
  Vpc,
} from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../shared';

export class CoreVpcNetwork extends Construct {
  vpc: Vpc;

  constructor(scope: Construct, id: string, reg: EnvironmentConfig) {
    super(scope, id);

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n-core-vpc`;

    this.vpc = new Vpc(this, prefix, {
      natGateways: 1,
      gatewayEndpoints: {
        S3: {
          service: GatewayVpcEndpointAwsService.S3,
          subnets: [{ subnetType: SubnetType.PRIVATE_WITH_EGRESS }],
        },
      },
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'public-subnets',
          subnetType: SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'isolated-subnets',
          subnetType: SubnetType.PRIVATE_ISOLATED,
        },
        {
          cidrMask: 24,
          name: 'private-with-egress-subnets',
          subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        },
      ],
    });
  }
}
