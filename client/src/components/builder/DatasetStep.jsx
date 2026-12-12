export default function DatasetStep({ datasets, selectedKey, onChoose, onNext }) {
  if (datasets.length === 0) {
    return <p className="error">No datasets found. Run "npm run seed" to load the sample data.</p>;
  }

  return (
    <>
      <fieldset className="dataset-options">
        <legend>Which data should this dashboard show?</legend>
        {datasets.map((dataset) => (
          <label key={dataset.key} className="dataset-option">
            <input
              type="radio"
              name="dataset"
              checked={dataset.key === selectedKey}
              onChange={() => onChoose(dataset)}
            />
            <span>
              <strong>{dataset.name}</strong>
              <span className="muted">{dataset.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="button" onClick={onNext} disabled={!selectedKey}>
        Next: Arrange widgets
      </button>
    </>
  );
}
