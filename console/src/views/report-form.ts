import { h } from './dom';

const examples = [
  'Unit failure on the up line at Grantham at 11:00, train 1A05 stopped in the platform',
  'Signal failure between Newark and Retford on the down line at 14:20',
  'Trespasser reported on both lines at Peterborough at 16:30',
  'Points failure at Barkston Junction at 09:15, Nottingham services can’t get through',
];

export function renderReportForm(
  onReport: (report: string) => void,
  busy: boolean,
  error?: string,
) {
  const report = h('textarea', {
    class: 'input',
    rows: '3',
    maxlength: '1000',
    placeholder: 'Describe the disruption as you would on the phone…',
  });
  const submit = h(
    'button',
    { class: 'button primary', type: 'submit' },
    busy ? 'Sending…' : 'Report disruption',
  );
  submit.disabled = busy;

  const form = h(
    'form',
    { class: 'card card-padded report' },
    h('div', { class: 'card-header bare' }, h('h2', {}, 'Report a disruption')),
    report,
    h(
      'div',
      { class: 'chips' },
      ...examples.map((example) => {
        const chip = h('button', { class: 'chip', type: 'button' }, example);
        chip.addEventListener('click', () => {
          report.value = example;
          report.focus();
        });
        return chip;
      }),
    ),
    error && h('p', { class: 'error', role: 'alert' }, error),
    h('div', { class: 'plan-actions' }, submit),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (report.value.trim()) onReport(report.value.trim());
  });
  return form;
}
