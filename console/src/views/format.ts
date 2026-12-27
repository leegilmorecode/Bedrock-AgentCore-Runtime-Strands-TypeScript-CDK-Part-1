import type {
  DeskEventKind,
  DisruptionStatus,
  ServiceStatus,
} from '@gilmore-rail/shared-domain';

export const formatClock = (date: Date = new Date()) =>
  date.toLocaleTimeString('en-GB', {
    timeZone: 'Europe/London',
    hour12: false,
  });

export const formatTime = (iso: string) => formatClock(new Date(iso));

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  });

type Tone = 'red' | 'amber' | 'green' | 'grey';

export const serviceStatus: Record<
  ServiceStatus,
  { label: string; tone: Tone }
> = {
  BLOCKED: { label: 'BLOCKED', tone: 'red' },
  DELAYED: { label: 'DELAYED', tone: 'amber' },
  AT_RISK: { label: 'AT RISK', tone: 'amber' },
  ON_TIME: { label: 'ON TIME', tone: 'green' },
};

export const eventTone: Record<DeskEventKind, Tone> = {
  input: 'grey',
  parse: 'green',
  tool: 'green',
  model: 'grey',
  plan: 'green',
  decision: 'amber',
  error: 'red',
  done: 'grey',
};

export const disruptionStatus: Record<
  DisruptionStatus,
  { label: string; tone: Tone }
> = {
  live: { label: 'LIVE', tone: 'amber' },
  'plan-ready': { label: 'PLAN PROPOSED', tone: 'green' },
  accepted: { label: 'PLAN ACCEPTED', tone: 'grey' },
  failed: { label: 'FAILED', tone: 'red' },
};
