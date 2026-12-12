import { z } from 'zod';
import { DASHBOARD_STATUSES, WIDGET_TYPES } from '../models/Dashboard.js';
import { datasetKey } from './dataset.validators.js';

// Without this check a malformed id would make Mongoose throw, giving a 500.
const params = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid dashboard id'),
});

const name = z.string().trim().min(1, 'Name is required').max(100);

const widget = z.object({
  id: z.string().min(1).max(50),
  type: z.enum(WIDGET_TYPES),
  title: z.string().trim().min(1, 'Title is required').max(100),
  field: z.string().min(1).max(50),
});

const widgets = z
  .array(widget)
  .max(50)
  // The builder finds the selected widget by id, so ids can't repeat.
  .refine(
    (list) => new Set(list.map((item) => item.id)).size === list.length,
    'Widget ids must be unique',
  );

export const dashboardIdSchema = z.object({ params });

export const createDashboardSchema = z.object({ body: z.object({ name }) });

export const updateDashboardSchema = z.object({
  params,
  body: z
    .object({
      name,
      datasetKey: datasetKey.nullable(),
      widgets,
      status: z.enum(DASHBOARD_STATUSES),
    })
    .partial()
    .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update'),
});
