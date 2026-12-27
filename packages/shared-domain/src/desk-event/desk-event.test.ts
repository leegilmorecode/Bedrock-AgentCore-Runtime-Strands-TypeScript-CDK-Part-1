import { describe, expect, it } from 'vitest';
import { deskEventSchema } from './desk-event';

const at = '2026-12-27T14:38:02.000Z';

describe('deskEventSchema', () => {
  it('accepts a parse event with a typed disruption', () => {
    const event = deskEventSchema.parse({
      kind: 'parse',
      at,
      disruption: {
        locationCode: 'GRA',
        line: 'up',
        incidentType: 'unit-failure',
        reportedAt: '14:38',
        summary: 'A unit has failed on the up line at Grantham.',
      },
    });

    expect(event.kind).toBe('parse');
  });

  it('rejects a disruption with a location the railway does not have', () => {
    const result = deskEventSchema.safeParse({
      kind: 'parse',
      at,
      disruption: {
        locationCode: 'CRE',
        line: 'up',
        incidentType: 'unit-failure',
        reportedAt: '14:38',
        summary: 'x',
      },
    });

    expect(result.success).toBe(false);
  });

  it('rejects a plan with more than five steps', () => {
    const result = deskEventSchema.safeParse({
      kind: 'plan',
      at,
      plan: { summary: 'x', steps: ['1', '2', '3', '4', '5', '6'] },
    });

    expect(result.success).toBe(false);
  });
});
