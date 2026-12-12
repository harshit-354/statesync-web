import WidgetEditor from './WidgetEditor.jsx';
import WidgetGrid from './WidgetGrid.jsx';
import WidgetList from './WidgetList.jsx';

export default function ArrangeStep({ builder, fields }) {
  const { draft, selectedWidgetId } = builder.state;
  const selected = draft.widgets.find((widget) => widget.id === selectedWidgetId);

  return (
    <>
      <div className="arrange-layout">
        <WidgetList
          widgets={draft.widgets}
          selectedId={selectedWidgetId}
          onAdd={() => builder.addWidget(fields[0].key)}
          onSelect={builder.selectWidget}
          onMove={builder.moveWidget}
          onRemove={builder.removeWidget}
        />
        <aside className="panel" aria-label="Widget settings">
          {selected ? (
            <>
              <WidgetEditor
                widget={selected}
                fields={fields}
                onChange={(changes) => builder.updateWidget(selected.id, changes)}
              />
              <WidgetGrid widgets={[selected]} datasetKey={draft.datasetKey} />
            </>
          ) : (
            <p className="muted">Select a widget to edit it.</p>
          )}
        </aside>
      </div>
      <button type="button" className="button" onClick={() => builder.goToStep(3)}>
        Next: Review & publish
      </button>
    </>
  );
}
