// The builder's whole working state, which useStateSync saves:
// { workflowStep, selectedWidgetId, draft: { datasetKey, widgets } }
// "restored" is an earlier working state to continue from, or null.
export function createBuilderState(dashboard, restored = null) {
  if (restored) {
    const { workflowStep, selectedWidgetId, draft } = restored;
    return { workflowStep, selectedWidgetId, draft };
  }

  return {
    workflowStep: 1,
    selectedWidgetId: null,
    draft: { datasetKey: dashboard.datasetKey, widgets: dashboard.widgets },
  };
}

function withWidgets(state, widgets) {
  return { ...state, draft: { ...state.draft, widgets } };
}

// Every edit goes through this one function. It never changes the old state, it
// returns a new one, so React sees the change and each action is easy to test.
export function builderReducer(state, action) {
  const { draft } = state;

  switch (action.type) {
    case 'stepChanged':
      return { ...state, workflowStep: action.step };

    case 'datasetChosen': {
      // Keep the widgets, but a field the new dataset doesn't have would give an
      // empty chart, so switch those to its first field.
      const fieldKeys = action.dataset.fields.map((field) => field.key);
      const widgets = draft.widgets.map((widget) =>
        fieldKeys.includes(widget.field) ? widget : { ...widget, field: fieldKeys[0] },
      );
      return { ...state, draft: { datasetKey: action.dataset.key, widgets } };
    }

    case 'widgetAdded':
      // Select it too, so its edit panel opens straight away.
      return {
        ...withWidgets(state, [...draft.widgets, action.widget]),
        selectedWidgetId: action.widget.id,
      };

    case 'widgetUpdated':
      return withWidgets(
        state,
        draft.widgets.map((widget) =>
          widget.id === action.id ? { ...widget, ...action.changes } : widget,
        ),
      );

    case 'widgetRemoved':
      return {
        ...withWidgets(
          state,
          draft.widgets.filter((widget) => widget.id !== action.id),
        ),
        selectedWidgetId: state.selectedWidgetId === action.id ? null : state.selectedWidgetId,
      };

    case 'widgetMoved': {
      // offset is -1 for up and 1 for down.
      const from = draft.widgets.findIndex((widget) => widget.id === action.id);
      const to = from + action.offset;
      if (from === -1 || to < 0 || to >= draft.widgets.length) return state;

      const widgets = [...draft.widgets];
      [widgets[from], widgets[to]] = [widgets[to], widgets[from]];
      return withWidgets(state, widgets);
    }

    case 'widgetSelected':
      return { ...state, selectedWidgetId: action.id };

    default:
      throw new Error(`Unknown builder action: ${action.type}`);
  }
}
