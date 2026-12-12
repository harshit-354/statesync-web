import mongoose from 'mongoose';

export const WIDGET_TYPES = ['kpi', 'bar', 'line', 'table'];
export const DASHBOARD_STATUSES = ['draft', 'published'];

const widgetSchema = new mongoose.Schema(
  {
    // Created in the browser, so a widget can be selected before it is saved.
    id: { type: String, required: true },
    type: { type: String, enum: WIDGET_TYPES, required: true },
    title: { type: String, required: true },
    // The dataset column this widget shows.
    field: { type: String, required: true },
  },
  { _id: false },
);

const dashboardSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    // Null until the user picks a dataset in step 1 of the builder.
    datasetKey: { type: String, default: null },
    widgets: [widgetSchema],
    status: { type: String, enum: DASHBOARD_STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

// Matches the list query: one owner's dashboards, newest change first.
dashboardSchema.index({ owner: 1, updatedAt: -1 });

export const Dashboard = mongoose.model('Dashboard', dashboardSchema);
