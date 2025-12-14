import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager';
import { ISecurityGroup, IVpc, Peer, Port, SecurityGroup } from 'aws-cdk-lib/aws-ec2';
import {
  ApplicationListener,
  ApplicationLoadBalancer,
  ApplicationProtocol,
  SslPolicy,
} from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { CnameRecord, HostedZone } from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../../shared';
import { config } from '../../../shared/config';

interface AlbProps {
  vpc: IVpc;
  reg: EnvironmentConfig;
}

export class CreateApplicationLoadBalancer extends Construct {
  httpsListener: ApplicationListener;
  albSg: ISecurityGroup;
  constructor(scope: Construct, id: string, props: AlbProps) {
    super(scope, id);

    const { vpc, reg } = props;

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n`;

    const hostedZone = HostedZone.fromHostedZoneAttributes(this, `${prefix}-public-hosted-zone`, {
      hostedZoneId: config.HOSTED_ZONE_ID,
      zoneName: config.HOSTED_ZONE_NAME,
    });

    const acm = new Certificate(this, 'acm', {
      domainName: `*.${config.HOSTED_ZONE_NAME}`,
      validation: CertificateValidation.fromDns(hostedZone),
    });

    this.albSg = new SecurityGroup(this, 'alb-sg', {
      securityGroupName: `${id}-alb`,
      vpc,
    });
    this.albSg.addIngressRule(Peer.anyIpv4(), Port.tcp(443), 'Allow traffic from anywhere to ALB on port 443');

    const alb = new ApplicationLoadBalancer(this, 'alb', {
      vpc,
      internetFacing: true,
      loadBalancerName: prefix,
      securityGroup: this.albSg,
    });

    this.httpsListener = alb.addListener('httpsListener', {
      port: 443,
      protocol: ApplicationProtocol.HTTPS,
      certificates: [acm],
      sslPolicy: SslPolicy.RECOMMENDED,
      open: true,
    });

    alb.addRedirect({
      sourceProtocol: ApplicationProtocol.HTTP,
      sourcePort: 80,
      targetProtocol: ApplicationProtocol.HTTPS,
      targetPort: 443,
      open: true,
    });

    new CnameRecord(this, `${prefix}-cname`, {
      zone: hostedZone,
      recordName: `n8n.${config.HOSTED_ZONE_NAME}`,
      domainName: alb.loadBalancerDnsName,
    });
  }
}
