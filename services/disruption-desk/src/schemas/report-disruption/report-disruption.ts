import { reportSchema } from '@schemas/invocation-request';
import { z } from 'zod';

export const reportDisruptionSchema = z.strictObject({ report: reportSchema });
