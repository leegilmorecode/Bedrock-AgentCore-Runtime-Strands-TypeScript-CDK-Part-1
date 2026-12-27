import { z } from 'zod';
import { disruptionSchema } from '../disruption';

export const disruptionStatuses = [
  'live',
  'plan-ready',
  'accepted',
  'failed',
] as const;

export type DisruptionStatus = (typeof disruptionStatuses)[number];

export const disruptionSummarySchema = z.object({
  disruptionId: z.uuid(),
  report: z.string(),
  status: z.enum(disruptionStatuses),
  disruption: disruptionSchema.optional(),
  created: z.iso.datetime(),
  updated: z.iso.datetime(),
});

export type DisruptionSummary = z.infer<typeof disruptionSummarySchema>;
