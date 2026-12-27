import type { AffectedServicesResult } from '@gilmore-rail/shared-domain';
import { h } from './dom';
import { serviceStatus } from './format';

export function renderServices(services?: AffectedServicesResult) {
  const heading = (...cells: string[]) =>
    h('tr', {}, ...cells.map((cell) => h('th', { class: 'mono' }, cell)));

  return h(
    'section',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h2', {}, 'Services affected'),
      services &&
        h(
          'span',
          { class: 'mono muted small' },
          `${services.services.length} of ${services.totalMatched} over this section`,
        ),
    ),
    services?.services.length
      ? h(
          'table',
          { class: 'services' },
          h('thead', {}, heading('HEADCODE', 'SERVICE', 'DUE', 'STATUS')),
          h(
            'tbody',
            {},
            ...services.services.map((service) => {
              const { label, tone } = serviceStatus[service.status];
              return h(
                'tr',
                {},
                h('td', { class: 'mono headcode' }, service.headcode),
                h('td', {}, `${service.origin} → ${service.destination}`),
                h('td', { class: 'mono muted' }, service.due),
                h(
                  'td',
                  {},
                  h('span', { class: `mono tag tag-${tone}` }, label),
                ),
              );
            }),
          ),
        )
      : h(
          'p',
          { class: 'empty' },
          services
            ? 'No services are due through this section.'
            : 'Waiting for the agent to check the timetable.',
        ),
  );
}
