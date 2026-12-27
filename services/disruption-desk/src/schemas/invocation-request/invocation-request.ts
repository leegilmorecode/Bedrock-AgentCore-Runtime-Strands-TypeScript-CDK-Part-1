import { recoveryPlanSchema } from '@gilmore-rail/shared-domain';
import { z } from 'zod';

export const reportSchema = z.string().trim().min(5).max(1000);

export const amendmentSchema = z.strictObject({
  note: z.string().trim().min(1).max(500),
  previousPlan: recoveryPlanSchema,
});

export const invocationRequestSchema = z.strictObject({
  disruptionId: z.uuid(),
  report: reportSchema,
  amendment: amendmentSchema.optional(),
});

export type InvocationRequest = z.infer<typeof invocationRequestSchema>;
