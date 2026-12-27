import { z } from 'zod';
import { disruptionSchema } from '../disruption';
import { recoveryPlanSchema } from '../recovery-plan';

export const toolNames = [
  'findAffectedServices',
  'findAvailableUnits',
  'recordIncident',
] as const;

export type ToolName = (typeof toolNames)[number];

const at = z.iso.datetime();

export const deskEventSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('input'), at, text: z.string() }),
  z.object({ kind: z.literal('parse'), at, disruption: disruptionSchema }),
  z.object({
    kind: z.literal('tool'),
    at,
    tool: z.enum(toolNames),
    status: z.enum(['success', 'error']),
    detail: z.string(),
    result: z.unknown().optional(),
  }),
  z.object({ kind: z.literal('model'), at, text: z.string() }),
  z.object({ kind: z.literal('plan'), at, plan: recoveryPlanSchema }),
  z.object({
    kind: z.literal('decision'),
    at,
    decision: z.enum(['accepted', 'amended']),
    note: z.string().optional(),
  }),
  z.object({ kind: z.literal('error'), at, message: z.string() }),
  z.object({
    kind: z.literal('done'),
    at,
    usage: z
      .object({
        inputTokens: z.int().nonnegative(),
        outputTokens: z.int().nonnegative(),
        cacheReadInputTokens: z.int().nonnegative(),
        cacheWriteInputTokens: z.int().nonnegative(),
      })
      .optional(),
  }),
]);

export type DeskEvent = z.infer<typeof deskEventSchema>;
export type DeskEventKind = DeskEvent['kind'];

export const storedDeskEventSchema = z.intersection(
  deskEventSchema,
  z.object({ disruptionId: z.uuid(), seq: z.int().positive() }),
);

export type StoredDeskEvent = z.infer<typeof storedDeskEventSchema>;
