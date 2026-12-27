import type { DisruptionSummary } from '@gilmore-rail/shared-domain';
import { h } from './dom';
import { disruptionStatus, formatDateTime } from './format';
import { disruptionTitle } from './header';

export function renderIncidentLog(
  disruptions?: DisruptionSummary[],
  error?: string,
) {
  const body = error
    ? h('p', { class: 'error', role: 'alert' }, error)
    : !disruptions
      ? h('p', { class: 'empty' }, 'Loading…')
      : !disruptions.length
        ? h('p', { class: 'empty' }, 'No disruptions reported yet.')
        : h(
            'ul',
            { class: 'log' },
            ...disruptions.map((item) => {
              const { label, tone } = disruptionStatus[item.status];
              return h(
                'li',
                {},
                h(
                  'a',
                  {
                    href: `#/disruptions/${item.disruptionId}`,
                    class: 'log-item',
                  },
                  h('span', { class: `mono tag tag-${tone}` }, label),
                  h(
                    'span',
                    { class: 'log-text' },
                    h(
                      'strong',
                      {},
                      item.disruption
                        ? disruptionTitle(item.disruption)
                        : item.report,
                    ),
                    h('span', { class: 'muted small' }, item.report),
                  ),
                  h(
                    'span',
                    { class: 'mono muted small' },
                    formatDateTime(item.created),
                  ),
                ),
              );
            }),
          );

  return h(
    'section',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h2', {}, 'Incident log'),
      h('span', { class: 'mono muted small' }, 'LAST 25'),
    ),
    body,
  );
}
