import { App } from 'aws-cdk-lib';
import { devEnv } from '../lib/shared';
import { SelfHostedN8nEcsStack } from '../lib/stacks/self-hosted-n8n-ecs';

const app = new App();

new SelfHostedN8nEcsStack(app, 'SelfHostedN8nEcsStack', devEnv, {
  env: devEnv,
});

app.synth();
