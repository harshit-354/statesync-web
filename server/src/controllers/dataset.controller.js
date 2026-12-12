import { Dataset } from '../models/Dataset.js';
import { AppError } from '../utils/AppError.js';

// The list leaves out rows: choosing a dataset only needs its description.
export async function listDatasets(req, res) {
  const datasets = await Dataset.find().select('-_id -__v -rows').sort('name').lean();
  res.json({ datasets });
}

export async function getDataset(req, res) {
  const dataset = await Dataset.findOne({ key: req.params.key }).select('-_id -__v').lean();

  if (!dataset) {
    throw new AppError(404, 'DATASET_NOT_FOUND', 'Dataset not found');
  }

  res.json({ dataset });
}
