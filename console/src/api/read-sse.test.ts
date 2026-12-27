import { describe, expect, it } from 'vitest';
import { readSse } from './read-sse';

const streamOf = (chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks)
        controller.enqueue(new TextEncoder().encode(chunk));
      controller.close();
    },
  });

describe('readSse', () => {
  it('reads named events split across chunks and skips heartbeats', async () => {
    const messages = [];
    for await (const message of readSse(
      streamOf([
        'event: disruption\ndata: {"disruptionId":"a"}\n\n: heart',
        'beat\n\nid: 1\nevent: desk\ndata: {"kind":"input"}\n\n',
      ]),
    )) {
      messages.push(message);
    }

    expect(messages).toEqual([
      { event: 'disruption', data: { disruptionId: 'a' } },
      { event: 'desk', data: { kind: 'input' } },
    ]);
  });
});
