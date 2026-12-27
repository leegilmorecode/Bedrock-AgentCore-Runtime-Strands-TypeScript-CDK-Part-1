import type {
  DisruptionSummary,
  StoredDeskEvent,
} from '@gilmore-rail/shared-domain';
import './styles.css';
import {
  acceptPlan,
  amendDisruption,
  type DeskStatus,
  getDeskStatus,
  listDisruptionEvents,
  listDisruptions,
  reportDisruption,
} from './api/desk-api';
import {
  applyEvent,
  applyEvents,
  type DeskState,
  emptyDeskState,
} from './state/desk-state';
import { renderActivity } from './views/activity';
import { h } from './views/dom';
import { createClock, renderHeader } from './views/header';
import { renderIncidentLog } from './views/incident-log';
import { renderPlan } from './views/plan';
import { type Route, renderRail } from './views/rail';
import { renderReportForm } from './views/report-form';
import { renderServices } from './views/services';

const POLL_MS = 2000;
const STATUS_MS = 60_000;
// longer than the web function timeout, so a run that died without a done event stops being polled
const STALE_RUN_MS = 5 * 60_000;

const app = document.querySelector<HTMLDivElement>('#app') as HTMLDivElement;
const clock = createClock();

let route: Route = 'live';
let desk: DeskState = emptyDeskState();
let status: DeskStatus | undefined;
let disruptions: DisruptionSummary[] | undefined;
let streaming = false;
let busy = false;
let error: string | undefined;
let lastProgress = Date.now();

function render() {
  const main =
    route === 'log'
      ? h(
          'div',
          { class: 'content' },
          h('div', { class: 'column' }, renderIncidentLog(disruptions, error)),
        )
      : h(
          'div',
          { class: 'content' },
          h(
            'div',
            { class: 'column' },
            !desk.disruptionId && renderReportForm(report, busy, error),
            desk.disruptionId && renderServices(desk.services),
            desk.disruptionId &&
              renderPlan(desk, { onAccept: accept, onAmend: amend }, busy),
            desk.disruptionId &&
              !desk.running &&
              h(
                'a',
                { href: '#/', class: 'new-report' },
                'Report another disruption',
              ),
          ),
          renderActivity(desk.activity, desk.running),
        );

  app.replaceChildren(
    h(
      'div',
      { class: 'layout' },
      renderRail(route, status),
      h(
        'main',
        { class: 'main' },
        renderHeader(desk, clock),
        h(
          'div',
          { class: 'banner' },
          h('span', { class: 'mono banner-tag' }, 'NEW IN ARTICLE 1'),
          h(
            'span',
            {},
            'The console, the streaming BFF and one Strands agent on AgentCore Runtime. Tools run inside the agent over seeded data.',
          ),
        ),
        main,
      ),
    ),
  );
}

const onEvent = (event: StoredDeskEvent) => {
  desk = applyEvent(desk, event);
  lastProgress = Date.now();
  render();
};

async function runStream(start: () => Promise<void>) {
  streaming = true;
  busy = true;
  error = undefined;
  render();
  try {
    await start();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Something went wrong';
  } finally {
    streaming = false;
    busy = false;
    render();
  }
}

function report(text: string) {
  void runStream(() =>
    reportDisruption(text, {
      onDisruption: (disruptionId) => {
        desk = emptyDeskState(disruptionId);
        location.hash = `#/disruptions/${disruptionId}`;
      },
      onEvent,
    }),
  );
}

function amend(note: string) {
  const { disruptionId } = desk;
  if (!disruptionId) return;
  void runStream(() => amendDisruption(disruptionId, note, { onEvent }));
}

async function accept() {
  if (!desk.disruptionId) return;
  busy = true;
  render();
  try {
    onEvent(await acceptPlan(desk.disruptionId));
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Something went wrong';
  } finally {
    busy = false;
    render();
  }
}

// re-attaches after a reload or a dropped stream by reading the event log the bff persisted
async function catchUp() {
  const { disruptionId } = desk;
  if (!disruptionId || streaming) return;
  try {
    const { events } = await listDisruptionEvents(disruptionId, desk.lastSeq);
    if (desk.disruptionId !== disruptionId) return;
    if (events.length) {
      desk = applyEvents(desk, events);
      lastProgress = Date.now();
      render();
    }
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Something went wrong';
    render();
  }
}

async function handleRoute() {
  const [, page, id] = location.hash.split('/');
  error = undefined;

  if (page === 'log') {
    route = 'log';
    disruptions = undefined;
    render();
    try {
      ({ disruptions } = await listDisruptions());
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Something went wrong';
    }
    render();
    return;
  }

  route = 'live';
  if (page === 'disruptions' && id) {
    if (desk.disruptionId !== id) {
      desk = emptyDeskState(id);
      lastProgress = Date.now();
      render();
      await catchUp();
    }
  } else if (!streaming) {
    desk = emptyDeskState();
  }
  render();
}

async function refreshStatus() {
  try {
    status = await getDeskStatus();
  } catch {
    status = { model: '', runtime: 'UNKNOWN' };
  }
  render();
}

setInterval(() => {
  const waiting = desk.running || (desk.disruptionId && !desk.lastSeq);
  const stale = Date.now() - lastProgress > STALE_RUN_MS;
  if (route === 'live' && waiting && !stale) {
    void catchUp();
  }
}, POLL_MS);
setInterval(refreshStatus, STATUS_MS);
window.addEventListener('hashchange', () => void handleRoute());

void refreshStatus();
void handleRoute();
