import { z } from 'zod';
import { objectId, uniqueWidgets, widget } from './dashboard.validators.js';
import { datasetKey } from './dataset.validators.js';

const params = z.object({ dashboardId: objectId });

// A draft may hold a half-typed widget, so its title can be blank. It isn't
// trimmed either: that would remove a space the user is still typing after.
const draftWidget = widget.extend({ title: z.string().max(100) });

export const stateParamsSchema = z.object({ params });

export const putStateSchema = z.object({
  params,
  body: z.object({
    // The version this device last saw. 0 means "I have never seen one".
    baseVersion: z.number().int().min(0),
    deviceId: z.string().min(1).max(50),
    deviceLabel: z.string().min(1).max(100),
    route: z.string().startsWith('/').max(200),
    workflowStep: z.number().int().min(1).max(3),
    selectedWidgetId: z.string().max(50).nullable(),
    draft: z.object({
      datasetKey: datasetKey.nullable(),
      widgets: uniqueWidgets(draftWidget),
    }),
    unsavedChangeCount: z.number().int().min(0),
    scrollY: z.number().min(0),
  }),
});
