import { datasets } from '../data/datasets.js';
import { Dataset } from '../models/Dataset.js';

// Replace each dataset by key, or insert it if it's missing. That makes it safe
// to run again: no duplicates, and edits to the sample data are picked up.
export async function seedDatasets() {
  for (const dataset of datasets) {
    await Dataset.replaceOne({ key: dataset.key }, dataset, { upsert: true });
  }
  return datasets.length;
}
