import type { StoredDeskEvent } from '@gilmore-rail/shared-domain';
import { describe, expect, it } from 'vitest';
import { applyEvent, applyEvents, emptyDeskState } from './desk-state';

const disruptionId = '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b';
const at = '2026-12-27T14:38:02.000Z';

const events: StoredDeskEvent[] = [
  {
    disruptionId,
    seq: 1,
    kind: 'input',
    at,
    text: 'A unit has failed at Grantham',
  },
  {
    disruptionId,
    seq: 2,
    kind: 'parse',
    at,
    disruption: {
      locationCode: 'GRA',
      line: 'up',
      incidentType: 'unit-failure',
      reportedAt: '14:38',
      summary: 'Unit failure on the up line at Grantham',
    },
  },
  {
    disruptionId,
    seq: 3,
    kind: 'tool',
    at,
    tool: 'findAffectedServices',
    status: 'success',
    detail: '1 of 11 services returned',
    result: {
      section: { route: 'ECML', from: 'Peterborough', to: 'Doncaster' },
      totalMatched: 11,
      services: [
        {
          headcode: '1A05',
          origin: 'Edinburgh',
          destination: "London King's Cross",
          due: '14:52',
          direction: 'up',
          status: 'BLOCKED',
        },
      ],
    },
  },
  {
    disruptionId,
    seq: 4,
    kind: 'plan',
    at,
    plan: { summary: 'Hold 1S14', steps: ['Hold 1S14 at Newark North Gate.'] },
  },
  { disruptionId, seq: 5, kind: 'done', at },
];

describe('applyEvents', () => {
  it('builds the desk from the event log', () => {
    const state = applyEvents(emptyDeskState(), events);

    expect(state).toMatchObject({
      disruptionId,
      running: false,
      lastSeq: 5,
      disruption: { locationCode: 'GRA' },
      services: { totalMatched: 11 },
      plan: { summary: 'Hold 1S14' },
    });
    expect(state.activity).toHaveLength(5);
  });

  it('is running between the input and the end of the run', () => {
    expect(applyEvents(emptyDeskState(), events.slice(0, 3)).running).toBe(
      true,
    );
  });

  it('ignores an event it has already seen from the other source', () => {
    const state = applyEvents(emptyDeskState(), events);

    expect(applyEvent(state, events[2])).toBe(state);
  });

  it('marks the plan accepted on an accept decision', () => {
    const state = applyEvent(applyEvents(emptyDeskState(), events), {
      disruptionId,
      seq: 6,
      kind: 'decision',
      at,
      decision: 'accepted',
    });

    expect(state.accepted).toBe(true);
  });
});
