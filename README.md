<p align="center">
  <a href="https://dev.to/vumdao">
    <img alt="Self-Hosted N8N on AWS ECS with AWS CDK Typescript" src="docs/images/cover.png" width="200" />
  </a>
</p>
<h1 align="center">
  <div><b>Self-Hosted N8N on AWS ECS with AWS CDK Typescript</b></div>
</h1>

## 📋 Abstract

This repository provides Infrastructure as Code (IaC) solution for deploying a self-hosted N8N workflow automation platform on AWS using the AWS Cloud Development Kit (CDK). The solution implements a scalable, cost-optimized, and highly available architecture leveraging AWS ECS Fargate, PostgreSQL RDS database instance, and ElastiCache Redis for queue management.

## 📑 Table of Contents

- [📋 Abstract](#-abstract)
- [📑 Table of Contents](#-table-of-contents)
- [🏗️ Architecture Overview](#️-architecture-overview)
- [🔍 Deep-Dive the Solution](#-deep-dive-the-solution)
- [🚀 Deploy CDK Stack and Test](#-deploy-cdk-stack-and-test)
  - [📋 Prerequisites](#-prerequisites)
  - [⚙️ Environment Setup](#️-environment-setup)
  - [🚀 Deployment Steps](#-deployment-steps)
  - [✅ Verify Deployment](#-verify-deployment)
  - [🧪 Testing N8N Workflows](#-testing-n8n-workflows)
- [🧹 Cleanup Stack](#-cleanup-stack)
- [🎉 Conclusion](#-conclusion)
- [📚 References](#-references)

## 🏗️ Architecture Overview

![Architecture Flow](docs/images/flow.png)

**Key Components:**

- **VPC with Multi-AZ Subnets**: Isolated network with public, private, and isolated subnets across multiple availability zones
- **Network Load Balancer (NLB)**: Distributes HTTPS traffic to N8N main service instances
- **ECS Fargate Cluster**: Runs containerized N8N services with auto-scaling capabilities
- **RDS PostgreSQL**: Multi-AZ managed database for workflow data persistence
- **ElastiCache Redis**: In-memory cache for BullMQ job queue management
- **AWS Cloud Map**: Service discovery for internal service-to-service communication

## 🔍 Deep-Dive the Solution

![Detailed Architecture Diagram](docs/images/diagram.png)

## 🚀 Deploy CDK Stack and Test

### 📋 Prerequisites

Before deploying, ensure you have:

- AWS CLI installed and configured (`aws configure`)
- Node.js 16+ and pnpm installed
- AWS CDK CLI installed (`npm install -g aws-cdk`)
- An AWS account with appropriate permissions
- A Route53 hosted zone (optional, for custom domain)

### ⚙️ Environment Setup

1. **Clone the repository:**

```bash
git clone git@github.com:vumdao/aws-cdk-self-hosted-n8n-infra.git
cd aws-cdk-self-hosted-n8n-infra
```

2. **Install dependencies:**

```bash
pnpm install
```

3. **Configure environment variables:** Create a `.env` file in the root directory:

```env
CDK_DEFAULT_ACCOUNT=your-aws-account-id
CDK_DEFAULT_REGION=your-aws-region
HOSTED_ZONE_NAME=example.com
HOSTED_ZONE_ID=Z1234567890ABC
```

### 🚀 Deployment Steps

1. **Synthesize CloudFormation template:**

```bash
pnpm run synth
```

2. **Review the changes:**

```bash
pnpm run diff
```

3. **Deploy the stack:**

```bash
pnpm run deploy
```

### ✅ Verify Deployment

After successful deployment, verify the resources in AWS Console:

**1. ECS Cluster:**

![ECS Cluster](docs/images/ecs_cluster.png)

The ECS cluster shows both N8N services running with the configured task definitions and capacity providers.

**2. Main Service:**

![Main Service](docs/images/main-service.png)

The N8N main service displays running tasks, auto-scaling configuration, and health status.

**3. Worker Service:**

![Worker Service](docs/images/worker-service.png)

The worker service shows active workers processing queued jobs with concurrency settings.

**4. Network Load Balancer:**

![NLB](docs/images/nlb.png)

The NLB shows the listener configuration and DNS name which is used to create alias record in route53.

**5. Target Group:**

![Target Group](docs/images/targetgroup.png)

The target group displays registered ECS tasks with health check status and routing configuration.

### 🧪 Testing N8N Workflows

**1. Access N8N UI:**

Navigate to your NLB DNS name or custom domain (if configured):

```
https://n8n.simflexcloud.com
```

![N8N Interface](docs/images/n8n.png)

The N8N interface shows the workflow editor where you can create, test, and monitor automation workflows.

**2. Create a Test Workflow:**

Example workflow: Send an inspirational quote from internet to Slack daily

**3. Verify Execution:**

![Slack Integration](docs/images/slack.png)

The Slack integration demonstrates successful workflow execution with the message being delivered to the configured Slack channel.

## 🧹 Cleanup Stack

To avoid ongoing AWS charges, destroy all resources:

```bash
# Destroy the CDK stack
pnpm run destroy
```

## 🎉 Conclusion

This CDK solution provides a scalable, and cost-optimized infrastructure as code (AWS CDK) for running N8N on AWS ECS.

---

## 📚 References

- https://github.com/azmimengu/aws-cdk-self-hosted-n8n-infra
