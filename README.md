![Bedrock AgentCore Runtime: Your First Strands Agent in TypeScript with the AWS CDK](./docs/images/cover.png)

# Amazon Bedrock AgentCore Runtime with Strands TypeScript and the AWS CDK - Part 1

In this article, we will cover how to host a Strands TypeScript agent on Amazon Bedrock AgentCore Runtime, and stream its work to a browser through an AWS Lambda Web Function and Amazon CloudFront, all built with the AWS CDK. We use our fictitious train operator GilmoreRAIL and its Disruption Desk: a duty controller reports a disruption in plain English, and the agent finds the affected services and spare units, logs an incident and drafts a recovery plan.

![image](./docs/images/console.png)

> Note: If you choose to deploy these resources you may be charged for usage.

> Note: This is a learning example. The console and the `/v1` API are not authenticated, so anyone with the CloudFront URL can run the agent and spend model tokens. Remove the stack when you are done.

You can find the associated article here: https://medium.com/@leejamesgilmore/bedrock-agentcore-runtime-your-first-strands-agent-in-typescript-with-the-aws-cdk-06e728674111

This is part 1 of 9 in the GilmoreRAIL series. Next: [Part 2, Bedrock AgentCore Gateway](https://github.com/leegilmorecode/Bedrock-AgentCore-Gateway-REST-APIs-to-MCP-Tools-Part-2).

### Architecture

![image](./docs/images/architecture.svg)

```mermaid
flowchart LR
  controller([Duty controller]) --> cf[Amazon CloudFront]
  cf -- "/*" --> s3[(Amazon S3<br/>console)]
  cf -- "/v1/* SSE" --> bff[Lambda Web Function<br/>Desk BFF]
  bff <--> ddb[(Amazon DynamoDB<br/>desk event log)]
  bff -- "InvokeAgentRuntime" --> agent[AgentCore Runtime<br/>Strands desk agent]
  agent -- "Converse stream" --> bedrock[Amazon Bedrock<br/>Nova 2 Lite]
  agent --- tools[[findAffectedServices<br/>findAvailableUnits<br/>recordIncident]]
```

1. The duty controller opens the console, a Vite app served from Amazon S3 through Amazon CloudFront.
2. They report a disruption. CloudFront routes `/v1/*` to the BFF, an Express 5 app on a Lambda Web Function.
3. The BFF creates the disruption in its Amazon DynamoDB event log, then calls `InvokeAgentRuntime` with the disruption id as the session id.
4. The Strands agent on AgentCore Runtime first extracts the location, line, incident type and time from the report as structured output. It then calls its three tools, `findAffectedServices`, `findAvailableUnits` and `recordIncident`, which run inside the agent over seeded data, and proposes a recovery plan.
5. The agent streams each step back as server-sent events. The BFF stores each event in DynamoDB and relays it to the console.
6. If the page reloads or the stream drops, the console catches up from `GET /v1/disruptions/:id/events?after=<seq>`.
7. The controller accepts the plan, or asks for an amendment, which runs the agent again with their note.

### What gets deployed

- **Stateful stack**: the desk's DynamoDB event log.
- **Stateless stack**:
  - The agent on AgentCore Runtime. It is an ARM64 container image that CDK builds and pushes to Amazon ECR.
  - The BFF on a Lambda Web Function.
  - The console bucket and the CloudFront distribution.
  - A CloudWatch dashboard, a cost alarm and a monthly budget, see [Watching the cost](#watching-the-cost).

### Prerequisites

- Node.js 24 (`nvm use` picks it up from `.nvmrc`).
- pnpm 12.31.0. The repo pins it in `package.json`, and Corepack, which ships with Node.js 24, installs it for you. Run `corepack enable` once, then check with `pnpm --version`. If you switch Node.js versions with nvm, run `corepack enable` again for the new version.
- Docker, running, for deploys, as CDK builds the agent's container image.

### Reporting a disruption

The following cURL command reports a disruption and streams the agent's work back:

```
curl -N -X POST "https://your-cloudfront-domain/v1/disruptions" \
     -H "Content-Type: application/json" \
     -d '{ "report": "Unit failure on the up line at Grantham at 11:00, 1A05 stopped in the platform" }'
```

### Before you deploy: check your model access

The agent uses Amazon Nova 2 Lite on Amazon Bedrock. Check that your account can call it before you deploy, using credentials for that account:

```
aws bedrock-runtime converse --region eu-west-1 \
  --model-id eu.amazon.nova-2-lite-v1:0 \
  --messages '[{"role":"user","content":[{"text":"Say hello"}]}]'
```

If the model replies, you are ready to deploy. If you get an `AccessDeniedException`, check that your credentials allow `bedrock:InvokeModel` and that no organisation policy (SCP) blocks the model or the profile's EU Regions.

> Note: To use a different model, check that your account can call it in the same way, then change `modelId` in `infra/app-config/app-config.ts`. Only set `effort` for Claude models that support it, and use `model-default` for everything else. Third-party models, such as Anthropic's Claude, can also need a use case form and a model agreement on your account.

### Deploying the Solution

To deploy the solution do the following which will deploy the `develop` environment to `eu-west-1`:

1. Run `pnpm install` in the root of the repo (see [Prerequisites](#prerequisites)).
2. In `infra/app-config/app-config.ts` replace the placeholder account ids (i.e. `111111111111` for `develop`) with your own AWS account ids. Ephemeral environments (i.e. `pr-123`) deploy to the `develop` account.
3. The agent calls Amazon Nova 2 Lite through the `eu.amazon.nova-2-lite-v1:0` cross-region inference profile. If your organisation uses a Region-allowlist SCP, it must allow the profile's EU destination Regions.
4. Make sure your AWS credentials are for the `develop` account (i.e. `export AWS_PROFILE=<your-develop-profile>`), and that the account is bootstrapped in `eu-west-1` (`npx cdk bootstrap aws://<account-id>/eu-west-1`).
5. In `infra/app-config/app-config.ts` set `alertEmail` to the email address that should get the cost alerts.
6. Run `pnpm deploy:develop` in the root of the repo, then confirm the subscription email from AWS.
7. Run `pnpm smoke` to check the deployed console, API and agent end to end.

To remove the solution run `pnpm remove:develop` in the root of the repo.

### Watching the cost

The console is public, so keep an eye on what the agent spends. The `ModelUsageDashboardUrl` output links to a CloudWatch dashboard with the model calls, tokens, errors and estimated cost. You are also emailed when:

- the estimated model cost goes over $0.50 in an hour
- the account's bill for the month reaches 80% and 100% of $5, or is forecast to go over it

Each run also stops after 12 model calls at most, using the Strands Agents `limits` option (a normal run makes 5), so an agent stuck in a loop cannot run up a bill. You can change this in `services/disruption-desk/src/agent/desk-agent.ts`.

The alert limits and model prices are in `infra/app-config/app-config.ts`. If you change the model, change the prices too.

> Note: The alerts tell you about spend, they do not stop it, and the limit applies to each run, not to the number of runs. If you get one you did not expect, run `pnpm remove:develop`. The dashboard and alarm count every call to the same model in the account and Region, and the budget covers every service in the account.

### Linting and formatting

The repo uses [Biome](https://biomejs.dev) to lint and format the code and to organise imports. Run `pnpm check` to see any issues, and `pnpm check:fix` to fix them. In VS Code, install the recommended Biome extension so files are fixed on save.

### Versions

| Package               | Version                       |
| --------------------- | ----------------------------- |
| `@strands-agents/sdk` | 1.30.0                        |
| `aws-cdk-lib`         | 2.279.0                       |
| `aws-cdk`             | 2.1152.0                      |
| `@biomejs/biome`      | 2.6.12                        |
| Node.js               | 24                            |
| Model                 | Nova 2 Lite on Amazon Bedrock |
