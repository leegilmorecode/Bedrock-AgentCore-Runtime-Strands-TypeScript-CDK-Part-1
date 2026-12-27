import type { Response } from 'express';

const HEARTBEAT_MS = 10_000;

export interface SseStream {
  send(data: unknown, options?: { id?: number; event?: string }): void;
  close(): void;
  readonly closed: boolean;
}

// heartbeats keep cloudfront's origin read timeout from cutting the stream between agent turns
export function openSseStream(res: Response): SseStream {
  let closed = false;

  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  const heartbeat = setInterval(() => {
    if (!closed) res.write(': heartbeat\n\n');
  }, HEARTBEAT_MS);

  res.on('close', () => {
    closed = true;
    clearInterval(heartbeat);
  });

  return {
    get closed() {
      return closed;
    },
    send(data, { id, event } = {}) {
      if (closed) return;
      const lines = [
        id !== undefined ? `id: ${id}` : undefined,
        event ? `event: ${event}` : undefined,
        `data: ${JSON.stringify(data)}`,
      ].filter(Boolean);
      res.write(`${lines.join('\n')}\n\n`);
    },
    close() {
      clearInterval(heartbeat);
      if (!closed) res.end();
      closed = true;
    },
  };
}

export async function* parseSseData(
  chunks: AsyncIterable<Uint8Array | string>,
): AsyncGenerator<unknown> {
  const decoder = new TextDecoder();
  let buffer = '';

  for await (const chunk of chunks) {
    buffer +=
      typeof chunk === 'string'
        ? chunk
        : decoder.decode(chunk, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const message = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const data = message
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
      if (data) yield JSON.parse(data);
      boundary = buffer.indexOf('\n\n');
    }
  }
}
