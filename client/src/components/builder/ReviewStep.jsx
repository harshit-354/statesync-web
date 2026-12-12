import WidgetGrid from './WidgetGrid.jsx';

// One line that says why a button is disabled, or what saving will do.
function getStatusMessage({ saving, hasBlankTitle, hasWidgets, hasChanges, isPublished }) {
  if (saving) return 'Saving…';
  if (hasBlankTitle) return 'Give every widget a title before saving.';
  if (!hasWidgets) {
    return isPublished
      ? 'A published dashboard needs at least one widget.'
      : 'Add at least one widget to publish.';
  }
  if (hasChanges) return 'You have changes that are not saved yet.';
  return isPublished
    ? 'Everything is saved and published.'
    : 'Everything is saved. Not published yet.';
}

export default function ReviewStep({ builder }) {
  const { state, saved, saving, saveError, unsavedChangeCount, save, publish } = builder;
  const { widgets, datasetKey } = state.draft;

  const hasWidgets = widgets.length > 0;
  const hasBlankTitle = widgets.some((widget) => !widget.title.trim());
  const hasChanges = unsavedChangeCount > 0;
  const isPublished = saved.status === 'published';

  // Saving keeps a published dashboard published, so it can't be saved empty.
  const canSave = !saving && !hasBlankTitle && hasChanges && (hasWidgets || !isPublished);
  const canPublish = !saving && !hasBlankTitle && hasWidgets && (hasChanges || !isPublished);

  return (
    <>
      <div className="review-actions">
        <button type="button" className="button secondary" onClick={save} disabled={!canSave}>
          Save
        </button>
        <button type="button" className="button" onClick={publish} disabled={!canPublish}>
          Publish
        </button>
        <p className="muted" role="status">
          {getStatusMessage({ saving, hasBlankTitle, hasWidgets, hasChanges, isPublished })}
        </p>
      </div>
      {saveError && (
        <p className="error" role="alert">
          Couldn't save: {saveError}
        </p>
      )}

      {hasWidgets && <WidgetGrid widgets={widgets} datasetKey={datasetKey} />}
    </>
  );
}
