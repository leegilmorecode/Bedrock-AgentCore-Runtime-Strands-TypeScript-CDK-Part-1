import { z } from 'zod';

export const disruptionIdParamsSchema = z.object({ id: z.uuid() });
