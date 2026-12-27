import { readFileSync } from 'node:fs';

type Outputs = Record<string, Record<string, string>>;

const outputs: Outputs = JSON.parse(
  readFileSync(new URL('../infra/cdk-outputs.json', import.meta.url), 'utf8'),
);
const stack = Object.values(outputs).find(
  ({ DistributionUrl }) => DistributionUrl,
);
if (!stack?.DistributionUrl) {
  throw new Error('No DistributionUrl in infra/cdk-outputs.json, deploy first');
}
const baseUrl = stack.DistributionUrl;

async function check(name: string, run: () => Promise<string>) {
  const started = Date.now();
  try {
    const detail = await run();
    console.log(`✓ ${name} (${Date.now() - started}ms) ${detail}`);
  } catch (error) {
    console.error(`✗ ${name}: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}

async function expectOk(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, init);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response;
}

await check('console is served', async () => {
  const html = await (await expectOk('/')).text();
  if (!html.includes('Disruption Desk')) throw new Error('unexpected page');
  return 'index.html';
});

await check('desk status', async () => {
  const status = await (await expectOk('/v1/status')).json();
  return JSON.stringify(status);
});

await check('report streams a recovery plan', async () => {
  const response = await expectOk('/v1/disruptions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      report:
        'Unit failure on the up line at Grantham at 11:00, 1A05 stopped in the platform',
    }),
  });
  const body = await response.text();
  const kinds = [...body.matchAll(/"kind":"(\w+)"/g)].map(([, kind]) => kind);
  if (!kinds.includes('plan')) {
    throw new Error(`no plan event, saw: ${kinds.join(', ') || 'nothing'}`);
  }
  return kinds.join(' → ');
});
