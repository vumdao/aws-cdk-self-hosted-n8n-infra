import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager';
import { ISecurityGroup, IVpc, Peer, Port, SecurityGroup } from 'aws-cdk-lib/aws-ec2';
import { NetworkListener, NetworkLoadBalancer, Protocol } from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { ARecord, HostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { LoadBalancerTarget } from 'aws-cdk-lib/aws-route53-targets';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../../shared';
import { config } from '../../../shared/config';

interface NlbProps {
  vpc: IVpc;
  reg: EnvironmentConfig;
}

export class CreateNetworkLoadBalancer extends Construct {
  httpsListener: NetworkListener;
  internalNlbSg: ISecurityGroup;

  constructor(scope: Construct, id: string, props: NlbProps) {
    super(scope, id);

    const { vpc, reg } = props;

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n`;

    const hostedZone = HostedZone.fromHostedZoneAttributes(this, `${prefix}-public-hosted-zone`, {
      hostedZoneId: config.HOSTED_ZONE_ID,
      zoneName: config.HOSTED_ZONE_NAME,
    });

    const certificate = new Certificate(this, 'certificate', {
      domainName: `*.${config.HOSTED_ZONE_NAME}`,
      validation: CertificateValidation.fromDns(hostedZone),
    });

    this.internalNlbSg = new SecurityGroup(this, `${prefix}-internal-nlb-sg`, {
      description: 'Security group for internal NLB',
      securityGroupName: `${prefix}-internal-nlb-sg`,
      vpc,
    });

    const externalNlbSg = new SecurityGroup(this, `${prefix}-external-nlb-sg`, {
      description: 'Security group for external NLB',
      securityGroupName: `${prefix}-external-nlb-sg`,
      vpc,
    });
    externalNlbSg.addIngressRule(Peer.anyIpv4(), Port.tcp(443), 'Allow inbound HTTPS traffic from anywhere');

    const nlb = new NetworkLoadBalancer(this, `${prefix}-nlb`, {
      vpc,
      internetFacing: true,
      loadBalancerName: `${prefix}-pub`,
      securityGroups: [this.internalNlbSg, externalNlbSg],
    });

    this.httpsListener = nlb.addListener('httpsListener', {
      port: 443,
      protocol: Protocol.TLS,
      certificates: [certificate],
    });

    new ARecord(this, `${prefix}-alias`, {
      zone: hostedZone,
      recordName: `n8n.${config.HOSTED_ZONE_NAME}`,
      target: RecordTarget.fromAlias(new LoadBalancerTarget(nlb)),
    });
  }
}
