import { z } from 'zod';
import { DASHBOARD_STATUSES, WIDGET_TYPES } from '../models/Dashboard.js';
import { datasetKey } from './dataset.validators.js';

// Without this check a malformed id would make Mongoose throw, giving a 500.
export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid dashboard id');

const params = z.object({ id: objectId });

const name = z.string().trim().min(1, 'Name is required').max(100);

export const widget = z.object({
  id: z.string().min(1).max(50),
  type: z.enum(WIDGET_TYPES),
  title: z.string().trim().min(1, 'Title is required').max(100),
  field: z.string().min(1).max(50),
});

// Takes the widget schema, because a synced draft has looser rules for a title.
export const uniqueWidgets = (widgetSchema) =>
  z
    .array(widgetSchema)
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
      widgets: uniqueWidgets(widget),
      status: z.enum(DASHBOARD_STATUSES),
    })
    .partial()
    .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update'),
});
