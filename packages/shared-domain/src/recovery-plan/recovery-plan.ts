import { z } from 'zod';

// what the agent writes
export const draftRecoveryPlanSchema = z.strictObject({
  summary: z
    .string()
    .min(1)
    .max(300)
    .describe('One or two sentences summarising the proposed recovery'),
  steps: z
    .array(z.string().min(1).max(300))
    .min(1)
    .max(5)
    .describe(
      'Ordered, concrete actions for the duty controller, each naming the services, units and locations involved',
    ),
});

// what is stored and shown: the summary has room for the incident reference added in front of it
export const recoveryPlanSchema = draftRecoveryPlanSchema.extend({
  summary: z.string().min(1).max(350),
});

export type RecoveryPlan = z.infer<typeof recoveryPlanSchema>;
