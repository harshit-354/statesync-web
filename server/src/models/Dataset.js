import mongoose from 'mongoose';

const datasetSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  // The column used for chart labels (the x axis), e.g. "month".
  labelField: { type: String, required: true },
  // The numeric columns a widget can show.
  fields: [{ _id: false, key: String, label: String }],
  // Mixed, because each dataset has its own columns.
  rows: [mongoose.Schema.Types.Mixed],
});

export const Dataset = mongoose.model('Dataset', datasetSchema);
