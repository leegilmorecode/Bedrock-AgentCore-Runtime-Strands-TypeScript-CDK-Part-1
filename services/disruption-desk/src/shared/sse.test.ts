import { describe, expect, it } from 'vitest';
import { parseSseData } from './sse';

async function collect(chunks: string[]) {
  async function* source() {
    yield* chunks;
  }
  const messages: unknown[] = [];
  for await (const message of parseSseData(source())) messages.push(message);
  return messages;
}

describe('parseSseData', () => {
  it('parses data messages split across chunks', async () => {
    expect(
      await collect([
        'data: {"kind":"in',
        'put"}\n\ndata: {"kind":"done"}\n\n',
      ]),
    ).toEqual([{ kind: 'input' }, { kind: 'done' }]);
  });

  it('ignores comments and heartbeats', async () => {
    expect(
      await collect([': heartbeat\n\n', 'id: 1\ndata: {"a":1}\n\n']),
    ).toEqual([{ a: 1 }]);
  });
});
