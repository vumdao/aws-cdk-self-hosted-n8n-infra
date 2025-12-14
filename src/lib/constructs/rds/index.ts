import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { IVpc, InstanceClass, InstanceSize, InstanceType, SecurityGroup, SubnetType } from 'aws-cdk-lib/aws-ec2';
import {
  Credentials,
  DatabaseInstance,
  DatabaseInstanceEngine,
  DatabaseSecret,
  ParameterGroup,
  PostgresEngineVersion,
  StorageType,
  SubnetGroup,
} from 'aws-cdk-lib/aws-rds';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../../shared';

interface N8NRDSPostgresProps {
  vpc: IVpc;
  reg: EnvironmentConfig;
}

export class N8NRDSPostgres extends Construct {
  databaseInstance: DatabaseInstance;
  postgresDBSg: SecurityGroup;
  databaseSecret: DatabaseSecret;
  databaseName: string = 'n8n';
  databaseUser: string = 'n8n_admin';
  constructor(scope: Construct, id: string, props: N8NRDSPostgresProps) {
    super(scope, id);

    const { vpc, reg } = props;

    const prefix = `${reg.pattern}-sfc-${reg.stage}-self-hosted-n8n-rds`;

    this.postgresDBSg = new SecurityGroup(this, `${prefix}-rds-postgres-sg`, {
      vpc,
      securityGroupName: `${prefix}-rds-postgres-sg`,
      description: 'Security group for Postgres RDS instance',
    });

    this.databaseSecret = new DatabaseSecret(this, `${prefix}-rds-postgres-secret`, {
      username: this.databaseUser,
    });

    const dbSubnetGroup = new SubnetGroup(this, `${prefix}-rds-postgres-subnet-group`, {
      subnetGroupName: `${prefix}-rds-postgres-subnet-group`,
      vpc,
      description: 'Subnet group for N8N PostgreSQL database',
      vpcSubnets: {
        subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        onePerAz: true,
      },
    });

    this.databaseInstance = new DatabaseInstance(this, `${prefix}-rds-postgres-database`, {
      instanceIdentifier: `${prefix}-instance`,
      engine: DatabaseInstanceEngine.postgres({
        version: PostgresEngineVersion.VER_18,
      }),
      instanceType: InstanceType.of(InstanceClass.T3, InstanceSize.MICRO),
      vpc,
      subnetGroup: dbSubnetGroup,
      securityGroups: [this.postgresDBSg],
      credentials: Credentials.fromSecret(
        Secret.fromSecretNameV2(this, `${prefix}-rds-postgres-secret-ref`, this.databaseSecret.secretName),
      ),
      databaseName: this.databaseName,
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      multiAz: true,
      storageType: StorageType.GP3,
      storageEncrypted: true,
      backupRetention: Duration.days(7),
      removalPolicy: RemovalPolicy.DESTROY,
      publiclyAccessible: false,
      parameterGroup: new ParameterGroup(this, `${prefix}-rds-postgres-parameter-group`, {
        engine: DatabaseInstanceEngine.postgres({
          version: PostgresEngineVersion.VER_18,
        }),
        description: `Parameter group for ${prefix}-rds-postgres-database`,
        parameters: {
          'rds.force_ssl': '1',
          'rds.logical_replication': '1',
          'rds.log_retention_period': '10080',
        },
      }),
    });
  }
}
