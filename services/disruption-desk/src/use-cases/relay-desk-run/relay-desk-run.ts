import { invokeDeskAgent } from '@adapters/secondary/agent-runtime-adapter';
import { putItem, updateItem } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import {
  disruptionPk,
  eventSk,
  SUMMARY_SK,
  statusAfter,
} from '@domain/desk-log';
import {
  type DeskEvent,
  deskEventSchema,
  type StoredDeskEvent,
} from '@gilmore-rail/shared-domain';
import type { InvocationRequest } from '@schemas/invocation-request';
import { getISOString, getLogger } from '@shared';

const tableName = config.get('tableName');

export type DeskEventSink = (event: StoredDeskEvent) => void;

export async function appendDeskEvent(
  disruptionId: string,
  seq: number,
  event: DeskEvent,
): Promise<StoredDeskEvent> {
  const stored = { ...event, disruptionId, seq } as StoredDeskEvent;
  await putItem(tableName, {
    pk: disruptionPk(disruptionId),
    sk: eventSk(seq),
    ...stored,
  });

  const status = statusAfter(event);
  if (status || event.kind === 'parse') {
    await updateItem(
      tableName,
      { pk: disruptionPk(disruptionId), sk: SUMMARY_SK },
      {
        updated: getISOString(),
        ...(status && { status }),
        ...(event.kind === 'parse' && { disruption: event.disruption }),
      },
    );
  }

  return stored;
}

// every event is written to the desk's log before it is streamed, so a reload can re-attach by polling
export async function relayDeskRunUseCase(
  request: InvocationRequest,
  firstSeq: number,
  sink: DeskEventSink,
): Promise<void> {
  const logger = getLogger();
  let seq = firstSeq;

  try {
    for await (const message of invokeDeskAgent(request)) {
      const parsed = deskEventSchema.safeParse(message);
      if (!parsed.success) {
        logger.warn(
          { error: parsed.error.message },
          'unrecognised agent event',
        );
        continue;
      }
      sink(await appendDeskEvent(request.disruptionId, seq++, parsed.data));
    }
  } catch (error) {
    logger.error({ err: error }, 'agent runtime invocation failed');
    sink(
      await appendDeskEvent(request.disruptionId, seq++, {
        kind: 'error',
        at: getISOString(),
        message: 'The desk agent is unavailable. Please try again.',
      }),
    );
  }

  logger.info({ events: seq - firstSeq }, 'desk run relayed');
}
