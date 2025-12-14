import { awscdk, javascript } from 'projen';
import { ProseWrap, QuoteProps, TrailingComma, UpdateSnapshot } from 'projen/lib/javascript';
const project = new awscdk.AwsCdkTypeScriptApp({
  cdkVersion: '2.232.2',
  defaultReleaseBranch: 'master',
  deps: ['cdk-nag', 'dotenv'],
  github: false,
  name: 'aws-cdk-self-hosted-n8n-infra',
  packageManager: javascript.NodePackageManager.PNPM,
  projenrcTs: true,

  appEntrypoint: 'bin/main.ts',
  jestOptions: {
    updateSnapshot: UpdateSnapshot.NEVER,
  },
  prettier: true,
  prettierOptions: {
    settings: {
      singleQuote: true,
      jsxSingleQuote: true,
      quoteProps: QuoteProps.PRESERVE,
      trailingComma: TrailingComma.ALL,
      proseWrap: ProseWrap.NEVER,
      printWidth: 125,
      cursorOffset: 0,
    },
  },
  gitIgnoreOptions: {
    ignorePatterns: ['cdk.context.json', 'cdk.out', '.env*', 'pnpm-lock.yaml', '.vscode/*'],
  },
});
project.synth();
