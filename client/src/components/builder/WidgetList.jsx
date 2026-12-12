const MAX_WIDGETS = 50; // Same limit as the API.

export default function WidgetList({ widgets, selectedId, onAdd, onSelect, onMove, onRemove }) {
  return (
    <div>
      <button
        type="button"
        className="button"
        onClick={onAdd}
        disabled={widgets.length >= MAX_WIDGETS}
      >
        Add widget
      </button>
      {widgets.length >= MAX_WIDGETS && (
        <p className="muted">A dashboard can have at most {MAX_WIDGETS} widgets.</p>
      )}

      {widgets.length === 0 ? (
        <p className="muted">No widgets yet. Add your first one.</p>
      ) : (
        <ol className="widget-list">
          {widgets.map((widget, index) => {
            const name = widget.title.trim() || 'Untitled widget';
            return (
              <li key={widget.id} className={widget.id === selectedId ? 'selected' : undefined}>
                <button
                  type="button"
                  className="widget-select"
                  aria-pressed={widget.id === selectedId}
                  onClick={() => onSelect(widget.id)}
                >
                  {name} <span className="muted">({widget.type})</span>
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${name} up`}
                  disabled={index === 0}
                  onClick={() => onMove(widget.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${name} down`}
                  disabled={index === widgets.length - 1}
                  onClick={() => onMove(widget.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-button danger"
                  aria-label={`Remove ${name}`}
                  onClick={() => onRemove(widget.id)}
                >
                  ✕
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
