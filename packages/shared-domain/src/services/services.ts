import { z } from 'zod';
import { clockTimeSchema } from '../disruption';
import { directions } from '../railway';

export const serviceStatuses = [
  'BLOCKED',
  'DELAYED',
  'AT_RISK',
  'ON_TIME',
] as const;

export type ServiceStatus = (typeof serviceStatuses)[number];

export const stationCallSchema = z.object({
  station: z.string(),
  time: clockTimeSchema,
});

export type StationCall = z.infer<typeof stationCallSchema>;

export const affectedServiceSchema = z.object({
  headcode: z.string(),
  origin: z.string(),
  destination: z.string(),
  due: clockTimeSchema,
  direction: z.enum(directions),
  status: z.enum(serviceStatuses),
  // timetabled, not live. optional so runs stored before these fields existed still load
  lastStation: stationCallSchema.nullish(),
  nextStation: stationCallSchema.nullish(),
  // where to hold it, in words the plan can use, i.e. "at Newark North Gate (due 11:15)"
  hold: z.string().nullish(),
  // the train that has broken down: it is at the disruption, whatever the timetable says
  failed: z.literal(true).optional(),
});

export type AffectedService = z.infer<typeof affectedServiceSchema>;

export const affectedServicesResultSchema = z.object({
  section: z.object({ route: z.string(), from: z.string(), to: z.string() }),
  totalMatched: z.int().nonnegative(),
  services: z.array(affectedServiceSchema),
});

export type AffectedServicesResult = z.infer<
  typeof affectedServicesResultSchema
>;
