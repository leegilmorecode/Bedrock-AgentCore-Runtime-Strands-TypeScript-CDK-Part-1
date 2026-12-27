import { z } from 'zod';
import { lines, locationCodes } from '../railway';

export const incidentTypes = [
  'unit-failure',
  'trespass',
  'signal-failure',
  'animals-on-line',
  'overhead-line-damage',
  'other',
] as const;

export type IncidentType = (typeof incidentTypes)[number];

export const incidentTypeLabels: Record<IncidentType, string> = {
  'unit-failure': 'Unit failure',
  trespass: 'Trespasser on the line',
  'signal-failure': 'Signal failure',
  'animals-on-line': 'Animals on the line',
  'overhead-line-damage': 'Overhead line damage',
  other: 'Disruption',
};

export const clockTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time must be HH:MM (24 hour)');

export const disruptionSchema = z.strictObject({
  locationCode: z
    .enum(locationCodes)
    .describe('The location code of the station or junction affected'),
  line: z
    .enum(lines)
    .describe(
      'The line blocked: up (towards London), down (away from London) or both',
    ),
  incidentType: z.enum(incidentTypes).describe('The type of incident'),
  reportedAt: clockTimeSchema.describe(
    'The time stated in the report, even if it is in the future, or the current time if it states none. HH:MM 24 hour UK time',
  ),
  summary: z
    .string()
    .min(1)
    .max(200)
    .describe('One sentence restating the disruption in operational terms'),
});

export type Disruption = z.infer<typeof disruptionSchema>;
