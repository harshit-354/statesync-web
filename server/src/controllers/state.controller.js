import { Dashboard } from '../models/Dashboard.js';
import { SessionState } from '../models/SessionState.js';
import { AppError } from '../utils/AppError.js';

const DUPLICATE_KEY = 11000; // MongoDB's error code for breaking a unique index.

function toPublicState(state) {
  return {
    dashboardId: state.dashboardId,
    deviceId: state.deviceId,
    deviceLabel: state.deviceLabel,
    route: state.route,
    workflowStep: state.workflowStep,
    selectedWidgetId: state.selectedWidgetId,
    draft: state.draft,
    unsavedChangeCount: state.unsavedChangeCount,
    scrollY: state.scrollY,
    version: state.version,
    updatedAt: state.updatedAt,
  };
}

// Having no state yet is normal, so both GETs answer 200 with null, not 404.
const sendState = (res, state) => res.json({ state: state && toPublicState(state) });

export async function getLatestState(req, res) {
  const state = await SessionState.findOne({ userId: req.userId }).sort({ updatedAt: -1 });
  // The client may be on any page, so it needs the name to say what to resume.
  const dashboard = state && (await Dashboard.findById(state.dashboardId));
  // A write that raced with a delete can leave a state without its dashboard.
  if (!dashboard) return sendState(res, null);

  res.json({ state: { ...toPublicState(state), dashboardName: dashboard.name } });
}

export async function getState(req, res) {
  const state = await SessionState.findOne({
    userId: req.userId,
    dashboardId: req.params.dashboardId,
  });
  sendState(res, state);
}

export async function putState(req, res) {
  const { dashboardId } = req.params;
  const { baseVersion, ...changes } = req.body;
  const key = { userId: req.userId, dashboardId };

  if (!(await Dashboard.exists({ _id: dashboardId, owner: req.userId }))) {
    throw new AppError(404, 'DASHBOARD_NOT_FOUND', 'Dashboard not found');
  }

  // Optimistic concurrency: the version is part of the filter, so MongoDB checks
  // it and writes in one atomic step. Reading the version first and writing
  // afterwards would leave a gap in which another device could write.
  const updated = await SessionState.findOneAndUpdate(
    { ...key, version: baseVersion },
    { $set: changes, $inc: { version: 1 } },
    { new: true, runValidators: true },
  );
  if (updated) return sendState(res, updated);

  // No match: either there is no state yet, or its version is a different one.
  if (baseVersion === 0) {
    try {
      const created = await SessionState.create({ ...key, ...changes, version: 1 });
      return sendState(res.status(201), created);
    } catch (err) {
      // Another device created it first, so this is a conflict like any other.
      if (err.code !== DUPLICATE_KEY) throw err;
    }
  }

  const current = await SessionState.findOne(key);
  if (!current) throw new AppError(404, 'STATE_NOT_FOUND', 'There is no saved state to update');

  // Send the winning version along, so the client can compare the two.
  throw new AppError(409, 'STATE_CONFLICT', 'This dashboard was changed on another device', {
    state: toPublicState(current),
  });
}
