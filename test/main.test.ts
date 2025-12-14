import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devEnv } from '../src/lib/shared';
import { SelfHostedN8nEcsStack } from '../src/lib/stacks/self-hosted-n8n-ecs';

test('Snapshot', () => {
  const app = new App();
  const stack = new SelfHostedN8nEcsStack(app, 'test', devEnv);

  const template = Template.fromStack(stack);
  expect(template.toJSON()).toMatchSnapshot();
});
