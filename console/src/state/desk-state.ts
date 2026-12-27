import {
  type AffectedServicesResult,
  affectedServicesResultSchema,
  type Disruption,
  type RecoveryPlan,
  type StoredDeskEvent,
} from '@gilmore-rail/shared-domain';

export interface DeskState {
  disruptionId?: string;
  disruption?: Disruption;
  services?: AffectedServicesResult;
  plan?: RecoveryPlan;
  accepted: boolean;
  running: boolean;
  activity: StoredDeskEvent[];
  lastSeq: number;
}

export const emptyDeskState = (disruptionId?: string): DeskState => ({
  disruptionId,
  accepted: false,
  running: false,
  activity: [],
  lastSeq: 0,
});

// the live stream and the polled log can both deliver an event, so anything already seen is ignored
export function applyEvent(
  state: DeskState,
  event: StoredDeskEvent,
): DeskState {
  if (event.seq <= state.lastSeq) return state;

  const next: DeskState = {
    ...state,
    disruptionId: event.disruptionId,
    lastSeq: event.seq,
    activity: [...state.activity, event],
  };

  switch (event.kind) {
    case 'input':
      return { ...next, running: true };
    case 'parse':
      return { ...next, disruption: event.disruption };
    case 'tool': {
      if (event.tool !== 'findAffectedServices' || event.status !== 'success') {
        return next;
      }
      const services = affectedServicesResultSchema.safeParse(event.result);
      return services.success ? { ...next, services: services.data } : next;
    }
    case 'plan':
      return { ...next, plan: event.plan };
    case 'decision':
      return event.decision === 'accepted'
        ? { ...next, accepted: true }
        : { ...next, running: true };
    case 'done':
    case 'error':
      return { ...next, running: false };
    default:
      return next;
  }
}

export const applyEvents = (state: DeskState, events: StoredDeskEvent[]) =>
  events.reduce(applyEvent, state);
