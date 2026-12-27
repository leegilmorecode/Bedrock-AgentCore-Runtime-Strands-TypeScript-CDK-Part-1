import { amendmentSchema } from '@schemas/invocation-request';
import { z } from 'zod';

export const amendDisruptionSchema = z.strictObject({
  note: amendmentSchema.shape.note,
});
