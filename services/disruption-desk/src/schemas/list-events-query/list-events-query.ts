import { z } from 'zod';

export const listEventsQuerySchema = z.object({
  after: z.coerce.number().int().min(0).default(0),
});
