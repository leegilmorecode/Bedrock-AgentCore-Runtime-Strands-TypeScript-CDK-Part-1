import {
  type Disruption,
  getLocation,
  getSection,
  incidentTypeLabels,
} from '@gilmore-rail/shared-domain';
import type { DeskState } from '../state/desk-state';
import { h } from './dom';
import { formatClock } from './format';

export const disruptionTitle = ({
  incidentType,
  line,
  locationCode,
}: Disruption) =>
  `${incidentTypeLabels[incidentType]} — ${line === 'both' ? 'both lines' : `${line} line`}, ${getLocation(locationCode).name}`;

function tag(state: DeskState) {
  if (!state.disruptionId)
    return h('span', { class: 'mono tag tag-green' }, 'DESK OPEN');
  if (state.accepted)
    return h('span', { class: 'mono tag tag-grey' }, 'PLAN ACCEPTED');
  if (state.running)
    return h('span', { class: 'mono tag tag-amber' }, 'DISRUPTION LIVE');
  if (state.plan)
    return h('span', { class: 'mono tag tag-green' }, 'PLAN PROPOSED');
  return h('span', { class: 'mono tag tag-red' }, 'NEEDS ATTENTION');
}

export function renderHeader(state: DeskState, clock: HTMLElement) {
  const { disruption } = state;
  const section = disruption && getSection(disruption.locationCode);

  return h(
    'header',
    { class: 'header' },
    h(
      'div',
      { class: 'header-text' },
      h(
        'div',
        { class: 'header-title' },
        tag(state),
        h(
          'h1',
          {},
          disruption
            ? disruptionTitle(disruption)
            : state.disruptionId
              ? 'Reading the report…'
              : 'No live disruption',
        ),
      ),
      h(
        'span',
        { class: 'muted' },
        disruption && section
          ? `Reported ${disruption.reportedAt} by Duty Controller · ${section.route}, ${section.from}–${section.to}`
          : 'Report a disruption in plain English and the desk agent drafts a recovery plan.',
      ),
    ),
    clock,
  );
}

export function createClock() {
  const clock = h('span', { class: 'mono clock' }, formatClock());
  setInterval(() => {
    clock.textContent = formatClock();
  }, 1000);
  return clock;
}
