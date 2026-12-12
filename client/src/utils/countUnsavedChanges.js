// The server trims titles when saving, so "Revenue " and "Revenue" are equal.
function isEdited(widget, savedWidget) {
  return (
    widget.title.trim() !== savedWidget.title.trim() ||
    widget.type !== savedWidget.type ||
    widget.field !== savedWidget.field
  );
}

// Counts how the draft differs from the saved dashboard. It compares the two
// instead of counting clicks, so undoing an edit by hand lowers the count.
// One change = a different dataset, a widget added, removed or edited (however
// many of its fields changed), or a different order.
export function countUnsavedChanges(draft, saved) {
  const draftIds = draft.widgets.map((widget) => widget.id);
  const savedById = new Map(saved.widgets.map((widget) => [widget.id, widget]));

  const added = draft.widgets.filter((widget) => !savedById.has(widget.id));
  const removed = saved.widgets.filter((widget) => !draftIds.includes(widget.id));
  const edited = draft.widgets.filter(
    (widget) => savedById.has(widget.id) && isEdited(widget, savedById.get(widget.id)),
  );

  // Compare the order of only the widgets in both versions. Otherwise adding or
  // removing one would also count as a reorder.
  const keptInDraftOrder = draftIds.filter((id) => savedById.has(id));
  const keptInSavedOrder = [...savedById.keys()].filter((id) => draftIds.includes(id));
  const reordered = keptInDraftOrder.join() !== keptInSavedOrder.join();

  const datasetChanged = draft.datasetKey !== saved.datasetKey;

  return (
    added.length + removed.length + edited.length + Number(reordered) + Number(datasetChanged)
  );
}
