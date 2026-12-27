import type { DeskEvent } from '@gilmore-rail/shared-domain';
import { describe, expect, it } from 'vitest';
import { eventSk, LAST_EVENT_SK, statusAfter } from './desk-log';

const at = '2026-12-27T14:38:02.000Z';

describe('eventSk', () => {
  it('pads the sequence so events sort in order', () => {
    expect(eventSk(7)).toBe('EVENT#000007');
    expect(eventSk(7) < eventSk(10)).toBe(true);
    expect(eventSk(999) < LAST_EVENT_SK).toBe(true);
  });
});

describe('statusAfter', () => {
  it.each<[DeskEvent, string | undefined]>([
    [{ kind: 'plan', at, plan: { summary: 's', steps: ['a'] } }, 'plan-ready'],
    [{ kind: 'error', at, message: 'm' }, 'failed'],
    [{ kind: 'decision', at, decision: 'accepted' }, 'accepted'],
    [{ kind: 'decision', at, decision: 'amended', note: 'n' }, 'live'],
    [{ kind: 'model', at, text: 't' }, undefined],
  ])('%j moves the disruption to %s', (event, expected) => {
    expect(statusAfter(event)).toBe(expected);
  });
});
