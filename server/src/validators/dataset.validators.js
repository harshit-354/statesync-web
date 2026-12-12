import { z } from 'zod';

// Also used by the dashboard validators, so both accept the same keys.
export const datasetKey = z
  .string()
  .max(50)
  .regex(/^[a-z_]+$/, 'Invalid dataset key');

export const datasetKeySchema = z.object({
  params: z.object({ key: datasetKey }),
});
