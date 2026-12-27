import type { DeskState } from '../state/desk-state';
import { h } from './dom';

export interface PlanActions {
  onAccept: () => void;
  onAmend: (note: string) => void;
}

export function renderPlan(
  state: DeskState,
  actions: PlanActions,
  busy: boolean,
) {
  const { plan, accepted, running } = state;

  if (!plan) {
    return h(
      'section',
      { class: 'card card-padded' },
      h(
        'div',
        { class: 'card-header bare' },
        h('h2', {}, 'Proposed recovery plan'),
      ),
      h(
        'p',
        { class: 'empty' },
        running ? 'The agent is drafting a plan…' : 'No plan yet.',
      ),
    );
  }

  const note = h('textarea', {
    class: 'input',
    rows: '2',
    maxlength: '500',
    placeholder:
      'What should the agent change? e.g. Keep 1S14 moving and use the Doncaster unit instead.',
  });
  const amendForm = h(
    'form',
    { class: 'amend', hidden: '' },
    note,
    h(
      'button',
      { class: 'button secondary', type: 'submit' },
      'Send amendment',
    ),
  );
  amendForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (note.value.trim()) actions.onAmend(note.value.trim());
  });

  const accept = h(
    'button',
    { class: 'button primary', type: 'button' },
    'Accept plan',
  );
  const amend = h(
    'button',
    { class: 'button secondary', type: 'button' },
    'Amend',
  );
  accept.addEventListener('click', actions.onAccept);
  amend.addEventListener('click', () => {
    amendForm.hidden = !amendForm.hidden;
    if (!amendForm.hidden) note.focus();
  });
  if (busy || running) {
    accept.disabled = true;
    amend.disabled = true;
  }

  return h(
    'section',
    { class: 'card card-padded' },
    h(
      'div',
      { class: 'card-header bare' },
      h('h2', {}, 'Proposed recovery plan'),
      h(
        'span',
        { class: `mono tag ${accepted ? 'tag-green' : 'tag-grey'}` },
        accepted ? 'ACCEPTED' : 'DRAFT · NOT ACTIONED',
      ),
    ),
    h('p', { class: 'plan-summary' }, plan.summary),
    h(
      'ol',
      { class: 'plan-steps' },
      ...plan.steps.map((step, index) =>
        h(
          'li',
          {},
          h('span', { class: 'mono step-number' }, String(index + 1)),
          h('span', {}, step),
        ),
      ),
    ),
    !accepted && h('div', { class: 'plan-actions' }, accept, amend),
    !accepted && amendForm,
  );
}
