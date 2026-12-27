import { z } from 'zod';
import { disruptionSchema } from '../disruption';

export const incidentRecordSchema = disruptionSchema
  .pick({ locationCode: true, line: true, incidentType: true, summary: true })
  .extend({
    reference: z.string().regex(/^GR-\d{4}$/),
    status: z.literal('open'),
    recordedAt: z.iso.datetime(),
  });

export type IncidentRecord = z.infer<typeof incidentRecordSchema>;
