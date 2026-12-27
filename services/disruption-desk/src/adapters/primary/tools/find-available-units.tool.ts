import { unitClasses } from '@domain/fleet';
import { clockTimeSchema } from '@gilmore-rail/shared-domain';
import { tool } from '@strands-agents/sdk';
import { findAvailableUnitsUseCase } from '@use-cases/find-available-units';
import { z } from 'zod';

/**
 * Agent tool that finds spare trains stabled near the disruption, nearest
 * first, that could cover a cancelled or failed service.
 */
export const findAvailableUnitsTool = tool({
  name: 'findAvailableUnits',
  description:
    'Find stabled units that could cover a cancelled or blocked service, nearest first, with when each is free to leave its current location, not when it would arrive. ' +
    'Call this when a service needs a replacement unit. Units in service or in maintenance are never returned. ' +
    'Returns at most `limit` units and `totalMatched`, the number within reach.',
  inputSchema: z.object({
    near: z
      .string()
      .describe('Station or junction name or code, e.g. "Grantham" or "GRA"'),
    at: clockTimeSchema.describe(
      'The time to measure availability from, HH:MM 24 hour UK time',
    ),
    unitClass: z
      .enum(unitClasses)
      .optional()
      .describe(
        'Leave out to search every class. Only set it if the controller asked for a class, e.g. 801 or 802',
      ),
    maxDistanceMiles: z.int().min(10).max(200).default(60),
    limit: z.int().min(1).max(5).default(3),
  }),
  callback: (input) => findAvailableUnitsUseCase(input),
});
