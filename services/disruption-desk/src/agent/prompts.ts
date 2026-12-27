import { findFailedHeadcode, statesClockTime } from '@domain/disruption-report';
import {
  type Disruption,
  getLocation,
  getSection,
  incidentTypeLabels,
  locations,
  type RecoveryPlan,
} from '@gilmore-rail/shared-domain';

// static text only: anything that changes per request belongs in the user message, or the cache misses
export const EXTRACTOR_SYSTEM_PROMPT = `You turn a duty controller's free-text disruption report into a typed disruption for GilmoreRAIL, a UK train operator on the East Coast Main Line.

Known locations (name and code): ${locations.map(({ name, code }) => `${name} (${code})`).join(', ')}.

Rules:
- Pick the nearest known location. "Outside Barkston" is Barkston Junction (BKJ).
- The up line runs towards London, the down line away from London. If the report names no line, use both.
- If the report states a time, always use it, even if it is in the future. Only use the current time if the report states none.
- Never invent details the report does not contain.`;

export const DESK_SYSTEM_PROMPT = `You are the GilmoreRAIL Disruption Desk agent. You help the duty controller in the East Coast Main Line control room recover the service when something goes wrong.

You are given a typed disruption: where it is, which line, what kind of incident, and when it was reported.

How you work:
1. Call findAffectedServices for the location, line and time, to learn which services are hit and how badly. If you are given a failed train, pass it as failedHeadcode.
2. If any service is BLOCKED or will need a replacement unit, call findAvailableUnits near the location, from the time of the disruption. Leave out unitClass, unless the controller asked for a class.
3. Call recordIncident exactly once to open the incident record.
4. Propose a recovery plan for the controller.

The recovery plan:
- At most five steps, in the order the controller should act.
- Each step is a concrete action that names the services by headcode, units by number and locations by name, e.g. "Hold 1S14 at Newark North Gate until the up line is clear."
- Give each service one action, in one step. Never hold a service in one step and divert, terminate or cancel it in another.
- To hold a service, copy the words in the hold field findAffectedServices returned for it, e.g. "Hold 1E18 at Newark North Gate" or "Hold 2G48 on the approach to Grantham". Never hold it anywhere else.
- The service marked failed has broken down at the disruption. Never hold it, and never say it can move. Its one step is to replace it with a spare unit, or to arrange its recovery if there is none.
- Never send a service back to, or through, a station it has already left. If the controller's report and the timetable disagree about where a service is, trust the report.
- Never propose a diversion or an alternative route: you have no route information.
- A unit's freeToLeaveAt is when it can leave the location it is stabled at, not when it reaches the disruption. Say "free to leave Doncaster Carr at 11:48", and never give an arrival time, or a departure time from the disruption.
- Only use services, units and incident references returned by the tools. Never invent a headcode, unit number or reference.
- Prefer holding or terminating short over cancelling, and say why when you cancel.
- Do not put the incident reference in the plan: it is added for you.
- You propose; the controller decides. Never state that an action has been taken.

Railway safety comes first. For a trespasser, animals on the line or overhead line damage, the first step is always to keep services stopped until the line is confirmed safe.

You cannot see crew rosters or road transport yet. If the plan needs either, say so in a step rather than guessing.`;

export function buildExtractionPrompt(
  report: string,
  currentTime: string,
): string {
  // a model can prefer the current time to the one in the report, so it only gets one of them
  const time = statesClockTime(report)
    ? 'The report states the time: use it.'
    : `Current UK time: ${currentTime}`;
  return `${time}\n\nController's report:\n${report}`;
}

export function buildDeskPrompt({
  report,
  disruption,
  amendment,
  openIncident,
}: {
  report: string;
  disruption: Disruption;
  amendment?: { note: string; previousPlan: RecoveryPlan };
  openIncident?: string;
}): string {
  const location = getLocation(disruption.locationCode);
  const section = getSection(disruption.locationCode);
  const failedHeadcode = findFailedHeadcode(report, disruption.incidentType);

  const lines = [
    `Controller's report: ${report}`,
    '',
    'Typed disruption:',
    `- Incident: ${incidentTypeLabels[disruption.incidentType]} (${disruption.incidentType})`,
    `- Location: ${location.name} (${location.code}), ${section.route} ${section.from} to ${section.to}`,
    `- Line: ${disruption.line}`,
    `- Reported at: ${disruption.reportedAt}`,
    `- Summary: ${disruption.summary}`,
    ...(failedHeadcode ? [`- Failed train: ${failedHeadcode}`] : []),
  ];

  if (openIncident) {
    lines.push(
      `- Incident: already recorded as ${openIncident}, so skip that step`,
    );
  }

  if (amendment) {
    lines.push(
      '',
      'You already proposed this plan:',
      ...amendment.previousPlan.steps.map((step, i) => `${i + 1}. ${step}`),
      '',
      `The controller asked for this change: ${amendment.note}`,
      'Revise the plan. Only call the tools again if the change needs new information.',
    );
  }

  return lines.join('\n');
}
