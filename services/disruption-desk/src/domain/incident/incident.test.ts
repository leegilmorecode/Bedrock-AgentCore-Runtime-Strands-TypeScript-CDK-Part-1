import { recoveryPlanSchema } from '@gilmore-rail/shared-domain';
import { describe, expect, it } from 'vitest';
import {
  createIncidentRecord,
  createIncidentReference,
  findIncidentReference,
  withIncidentReference,
} from './incident';

describe('createIncidentReference', () => {
  it.each([
    [0, 'GR-1000'],
    [0.99999, 'GR-9999'],
  ])('maps %s to %s', (value, expected) => {
    expect(createIncidentReference(() => value)).toBe(expected);
  });
});

describe('createIncidentRecord', () => {
  it('opens an incident against the location and line', () => {
    expect(
      createIncidentRecord(
        {
          locationCode: 'GRA',
          line: 'up',
          incidentType: 'unit-failure',
          summary: 'Unit failed on the up line at Grantham',
        },
        '2026-12-27T14:38:21.000Z',
        'GR-4471',
      ),
    ).toEqual({
      locationCode: 'GRA',
      line: 'up',
      incidentType: 'unit-failure',
      summary: 'Unit failed on the up line at Grantham',
      reference: 'GR-4471',
      status: 'open',
      recordedAt: '2026-12-27T14:38:21.000Z',
    });
  });
});

describe('withIncidentReference', () => {
  const plan = { summary: 'Hold 1E18.', steps: ['Hold 1E18.'] };

  it('adds the reference once', () => {
    const once = withIncidentReference(plan, 'GR-4471');
    expect(once.summary).toBe('Incident GR-4471: Hold 1E18.');
    expect(withIncidentReference(once, 'GR-4471')).toEqual(once);
    expect(findIncidentReference(once.summary)).toBe('GR-4471');
  });

  it('leaves the plan alone when no incident was recorded', () => {
    expect(withIncidentReference(plan, undefined)).toEqual(plan);
  });

  it('keeps the longest summary the agent can write whole and valid', () => {
    const long = { ...plan, summary: 'x'.repeat(300) };
    const result = withIncidentReference(long, 'GR-4471');
    expect(result.summary).toContain(long.summary);
    expect(recoveryPlanSchema.safeParse(result).success).toBe(true);
  });
});
