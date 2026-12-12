import { useFetch } from '../../hooks/useFetch.js';
import WidgetChart from './WidgetChart.jsx';

// Loads the dataset's rows once and draws every widget from them. Used for the
// one-widget preview in step 2 and for the whole dashboard in step 3.
export default function WidgetGrid({ widgets, datasetKey }) {
  const { data, error, reload } = useFetch(`/datasets/${datasetKey}`);

  if (error) {
    return (
      <p className="error" role="alert">
        Couldn't load the data: {error.message}{' '}
        <button type="button" className="link-button" onClick={reload}>
          Try again
        </button>
      </p>
    );
  }

  if (!data) return <p className="muted">Loading data…</p>;

  return (
    <div className="widget-grid">
      {widgets.map((widget) => (
        <article key={widget.id} className="panel">
          <h3>{widget.title.trim() || 'Untitled widget'}</h3>
          <WidgetChart widget={widget} dataset={data.dataset} />
        </article>
      ))}
    </div>
  );
}
