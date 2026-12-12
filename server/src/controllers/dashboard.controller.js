import { Dashboard } from '../models/Dashboard.js';
import { Dataset } from '../models/Dataset.js';
import { SessionState } from '../models/SessionState.js';
import { AppError } from '../utils/AppError.js';

// Every query below filters by owner, so someone else's dashboard looks exactly
// like one that doesn't exist. A 403 would reveal that the id is real.
const ownedBy = (req) => ({ _id: req.params.id, owner: req.userId });
const notFound = () => new AppError(404, 'DASHBOARD_NOT_FOUND', 'Dashboard not found');

function toPublicDashboard(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    datasetKey: dashboard.datasetKey,
    widgets: dashboard.widgets,
    status: dashboard.status,
    createdAt: dashboard.createdAt,
    updatedAt: dashboard.updatedAt,
  };
}

export async function listDashboards(req, res) {
  const dashboards = await Dashboard.find({ owner: req.userId }).sort({ updatedAt: -1 });
  res.json({ dashboards: dashboards.map(toPublicDashboard) });
}

export async function createDashboard(req, res) {
  // The owner comes from the token, never from the request body.
  const dashboard = await Dashboard.create({ owner: req.userId, name: req.body.name });
  res.status(201).json({ dashboard: toPublicDashboard(dashboard) });
}

export async function getDashboard(req, res) {
  const dashboard = await Dashboard.findOne(ownedBy(req));
  if (!dashboard) throw notFound();

  res.json({ dashboard: toPublicDashboard(dashboard) });
}

export async function updateDashboard(req, res) {
  const { datasetKey } = req.body;
  if (datasetKey && !(await Dataset.exists({ key: datasetKey }))) {
    throw new AppError(400, 'UNKNOWN_DATASET', 'This dataset does not exist');
  }

  // $set with only the fields that were sent, in one atomic operation. Loading,
  // changing and saving could overwrite an edit made in between.
  const dashboard = await Dashboard.findOneAndUpdate(
    ownedBy(req),
    { $set: req.body },
    { new: true, runValidators: true },
  );
  if (!dashboard) throw notFound();

  res.json({ dashboard: toPublicDashboard(dashboard) });
}

export async function deleteDashboard(req, res) {
  const dashboard = await Dashboard.findOneAndDelete(ownedBy(req));
  if (!dashboard) throw notFound();

  // Otherwise "resume where you left off" could point to a deleted dashboard.
  await SessionState.deleteMany({ dashboardId: dashboard._id });

  res.status(204).end();
}
