import { useReducer, useState } from 'react';
import { api } from '../api.js';
import { builderReducer, createBuilderState } from '../utils/builderReducer.js';
import { countUnsavedChanges } from '../utils/countUnsavedChanges.js';
import { createId } from '../utils/createId.js';

// Holds two versions of the dashboard: "state.draft", which the user is editing,
// and "saved", the last version the server confirmed.
// "restored" is the working state to continue from, or null to start fresh.
export function useBuilder(dashboard, restored) {
  const [state, dispatch] = useReducer(builderReducer, dashboard, () =>
    createBuilderState(dashboard, restored),
  );
  const [saved, setSaved] = useState(dashboard);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  async function persist(changes) {
    setSaveError(null);
    setSaving(true);
    try {
      const data = await api(`/dashboards/${dashboard.id}`, {
        method: 'PATCH',
        body: { ...state.draft, ...changes },
      });
      // Only "saved" is replaced. The draft stays as it is, so an edit made
      // while this request was running isn't lost: it counts as unsaved.
      setSaved(data.dashboard);
    } catch (err) {
      setSaveError(err.details?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  }

  return {
    state,
    saved,
    saving,
    saveError,
    unsavedChangeCount: countUnsavedChanges(state.draft, saved),

    goToStep: (step) => {
      setSaveError(null); // An old error would be misleading after more edits.
      dispatch({ type: 'stepChanged', step });
    },
    chooseDataset: (dataset) => dispatch({ type: 'datasetChosen', dataset }),
    addWidget: (field) =>
      dispatch({
        type: 'widgetAdded',
        // The id is made here because a reducer must be pure: React may run it twice.
        widget: { id: createId(), type: 'bar', title: 'New widget', field },
      }),
    updateWidget: (id, changes) => dispatch({ type: 'widgetUpdated', id, changes }),
    removeWidget: (id) => dispatch({ type: 'widgetRemoved', id }),
    moveWidget: (id, offset) => dispatch({ type: 'widgetMoved', id, offset }),
    selectWidget: (id) => dispatch({ type: 'widgetSelected', id }),

    save: () => persist({}),
    publish: () => persist({ status: 'published' }),
  };
}
