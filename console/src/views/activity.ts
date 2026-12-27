import { getLocation, type StoredDeskEvent } from '@gilmore-rail/shared-domain';
import { h } from './dom';
import { eventTone, formatTime } from './format';

function describe(event: StoredDeskEvent): { title: string; detail: string } {
  switch (event.kind) {
    case 'input':
      return { title: 'Disruption received', detail: `“${event.text}”` };
    case 'parse': {
      const { locationCode, line, incidentType, reportedAt } = event.disruption;
      return {
        title: 'Extracted disruption',
        detail: `location ${getLocation(locationCode).name} · line ${line} · type ${incidentType} · ${reportedAt}`,
      };
    }
    case 'tool':
      return { title: event.tool, detail: event.detail };
    case 'model':
      return { title: 'Reasoning', detail: event.text };
    case 'plan':
      return { title: 'Recovery plan proposed', detail: event.plan.summary };
    case 'decision':
      return event.decision === 'accepted'
        ? { title: 'Plan accepted', detail: 'Accepted by the duty controller.' }
        : { title: 'Amendment requested', detail: `“${event.note ?? ''}”` };
    case 'error':
      return { title: 'Something went wrong', detail: event.message };
    case 'done':
      return {
        title: 'Finished',
        detail: event.usage
          ? `${event.usage.inputTokens} input · ${event.usage.cacheReadInputTokens} cached · ${event.usage.outputTokens} output tokens`
          : 'The agent has finished.',
      };
  }
}

export function renderActivity(activity: StoredDeskEvent[], running: boolean) {
  const items = activity.map((event) => {
    const { title, detail } = describe(event);
    const tone =
      event.kind === 'tool' && event.status === 'error'
        ? 'red'
        : eventTone[event.kind];
    return h(
      'li',
      { class: 'activity-item' },
      h('span', { class: 'mono activity-time' }, formatTime(event.at)),
      h(
        'div',
        { class: 'activity-body' },
        h(
          'div',
          { class: 'activity-heading' },
          h(
            'span',
            { class: `mono tag tag-${tone}` },
            event.kind.toUpperCase(),
          ),
          h('span', { class: 'activity-title' }, title),
        ),
        h('span', { class: 'activity-detail' }, detail),
      ),
    );
  });

  return h(
    'aside',
    { class: 'card activity' },
    h(
      'div',
      { class: 'card-header' },
      h('span', { class: `dot ${running ? 'dot-live' : ''}` }),
      h('h2', {}, 'Agent activity'),
      h('span', { class: 'mono muted small' }, 'SSE'),
    ),
    activity.length
      ? h('ol', { class: 'activity-list' }, ...items)
      : h(
          'p',
          { class: 'empty' },
          'Report a disruption to see the agent work.',
        ),
    running &&
      h(
        'p',
        { class: 'activity-pending' },
        h('span', { class: 'mono activity-time' }, ''),
        'Drafting recovery plan…',
      ),
  );
}
