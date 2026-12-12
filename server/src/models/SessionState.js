import mongoose from 'mongoose';
import { WIDGET_TYPES } from './Dashboard.js';

// Like a saved widget, but the title may be blank: this is work in progress,
// and the user may have just cleared the title to type a new one.
const draftWidgetSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: WIDGET_TYPES, required: true },
    title: { type: String, default: '' },
    field: { type: String, required: true },
  },
  { _id: false },
);

const draftSchema = new mongoose.Schema(
  {
    datasetKey: { type: String, default: null },
    widgets: [draftWidgetSchema],
  },
  { _id: false },
);

// Where a user is in one dashboard, including edits they haven't saved to it.
const sessionStateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dashboardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dashboard', required: true },
    // The device that wrote this version.
    deviceId: { type: String, required: true },
    deviceLabel: { type: String, required: true },
    route: { type: String, required: true },
    workflowStep: { type: Number, required: true },
    selectedWidgetId: { type: String, default: null },
    draft: { type: draftSchema, required: true },
    unsavedChangeCount: { type: Number, required: true },
    scrollY: { type: Number, required: true },
    // Goes up by 1 on every write. A device must name the version it started
    // from, which is how the server notices that another device wrote first.
    version: { type: Number, required: true },
  },
  { timestamps: true },
);

// One state per user and dashboard. Unique, so that two devices sending the
// first write at the same moment can't both create one.
sessionStateSchema.index({ userId: 1, dashboardId: 1 }, { unique: true });
// Matches the query for a user's most recent state.
sessionStateSchema.index({ userId: 1, updatedAt: -1 });

export const SessionState = mongoose.model('SessionState', sessionStateSchema);
