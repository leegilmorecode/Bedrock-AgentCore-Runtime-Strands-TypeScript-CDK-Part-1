import { z } from 'zod';
import { clockTimeSchema } from '../disruption';

export const availableUnitSchema = z.object({
  unit: z.string(),
  unitClass: z.string(),
  location: z.string(),
  locationCode: z.string(),
  distanceMiles: z.number().nonnegative(),
  freeToLeaveAt: clockTimeSchema,
});

export type AvailableUnit = z.infer<typeof availableUnitSchema>;

export const availableUnitsResultSchema = z.object({
  near: z.string(),
  totalMatched: z.int().nonnegative(),
  units: z.array(availableUnitSchema),
});

export type AvailableUnitsResult = z.infer<typeof availableUnitsResultSchema>;
