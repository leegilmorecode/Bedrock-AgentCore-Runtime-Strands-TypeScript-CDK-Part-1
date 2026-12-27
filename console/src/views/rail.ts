import type { DeskStatus } from '../api/desk-api';
import { h } from './dom';

export type Route = 'live' | 'log';

const runtimeLabel = (runtime?: string) =>
  !runtime
    ? 'Checking…'
    : runtime === 'READY'
      ? 'Healthy · live'
      : runtime.toLowerCase();

export function renderRail(route: Route, status?: DeskStatus) {
  const link = (href: string, label: string, active: boolean) =>
    h(
      'li',
      {},
      h('a', { href, class: `rail-link ${active ? 'active' : ''}` }, label),
    );

  const placeholder = (label: string) =>
    h(
      'li',
      {},
      h(
        'span',
        { class: 'rail-link disabled', title: 'Arrives in Part 2' },
        label,
        h('span', { class: 'mono rail-soon' }, 'PART 2'),
      ),
    );

  return h(
    'nav',
    { class: 'rail' },
    h(
      'div',
      { class: 'brand' },
      h(
        'span',
        { class: 'brand-name' },
        h('img', { src: '/favicon.svg', alt: '' }),
        'GilmoreRAIL',
      ),
      h('span', { class: 'mono brand-sub' }, 'DISRUPTION DESK'),
    ),
    h(
      'ul',
      { class: 'rail-nav' },
      link('#/', 'Live desk', route === 'live'),
      link('#/log', 'Incident log', route === 'log'),
      placeholder('Working timetable'),
      placeholder('Fleet'),
    ),
    h(
      'div',
      { class: 'runtime-card' },
      h('span', { class: 'mono runtime-label' }, 'AGENT RUNTIME'),
      h(
        'span',
        { class: 'runtime-status' },
        h('span', {
          class: `dot ${status?.runtime === 'READY' ? 'dot-live' : 'dot-idle'}`,
        }),
        runtimeLabel(status?.runtime),
      ),
      h('span', { class: 'mono runtime-model' }, status?.model ?? ''),
    ),
  );
}
