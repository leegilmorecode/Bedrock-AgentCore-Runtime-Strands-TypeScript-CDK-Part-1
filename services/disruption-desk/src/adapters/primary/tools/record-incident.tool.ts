import { incidentTypes, lines } from '@gilmore-rail/shared-domain';
import { tool } from '@strands-agents/sdk';
import { recordIncidentUseCase } from '@use-cases/record-incident';
import { z } from 'zod';

/**
 * Agent tool that logs the disruption as an incident and returns its
 * reference number for the recovery plan.
 */
export const recordIncidentTool = tool({
  name: 'recordIncident',
  description:
    'Open an incident record against the location and line, and get its reference (e.g. GR-4471). ' +
    'Call this once per disruption, after you know what happened and where. Do not call it twice for the same disruption. ' +
    'Returns the incident record with its reference.',
  inputSchema: z.object({
    location: z
      .string()
      .describe('Station or junction name or code, e.g. "Grantham" or "GRA"'),
    line: z.enum(lines),
    incidentType: z.enum(incidentTypes),
    summary: z
      .string()
      .min(1)
      .max(200)
      .describe('One sentence describing the incident for the log'),
  }),
  callback: (input) => recordIncidentUseCase(input),
});
