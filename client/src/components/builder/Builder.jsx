import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBuilder } from '../../hooks/useBuilder.js';
import { useStateSync } from '../../hooks/useStateSync.js';
import { chooseStartState, readLocalState } from '../../utils/localState.js';
import ArrangeStep from './ArrangeStep.jsx';
import ConflictDialog from './ConflictDialog.jsx';
import DatasetStep from './DatasetStep.jsx';
import ReviewStep from './ReviewStep.jsx';
import Stepper from './Stepper.jsx';
import SyncStatus from './SyncStatus.jsx';

export default function Builder({ dashboard, datasets, remoteState }) {
  const { user } = useAuth();
  // Decided once, when the page opens. Later changes come from the user.
  const [start] = useState(() =>
    chooseStartState(readLocalState(user.id, dashboard.id), remoteState),
  );
  const builder = useBuilder(dashboard, start.state);
  const { state, saved, unsavedChangeCount } = builder;
  const sync = useStateSync(dashboard.id, start, { ...state, unsavedChangeCount });
  const { draft } = state;
  // Undefined until step 1 is done, or if the saved dataset no longer exists.
  const dataset = datasets.find((item) => item.key === draft.datasetKey);
  // A restored step 2 or 3 can't be shown if its dataset is gone.
  const workflowStep = dataset ? state.workflowStep : 1;

  function handleChooseDataset(nextDataset) {
    const fieldKeys = nextDataset.fields.map((field) => field.key);
    const resetCount = draft.widgets.filter((widget) => !fieldKeys.includes(widget.field)).length;

    // Choosing the old dataset again wouldn't bring these fields back, so ask first.
    const question = `${nextDataset.name} doesn't have the fields used by ${resetCount} of your widgets. Switch, and show "${nextDataset.fields[0].label}" in them instead?`;
    if (resetCount > 0 && !window.confirm(question)) return;

    builder.chooseDataset(nextDataset);
  }

  return (
    <section>
      <header className="builder-header">
        <h1>{saved.name}</h1>
        <p className="muted">
          {saved.status === 'published' ? 'Published' : 'Draft'}
          {' · '}
          {unsavedChangeCount === 0
            ? 'No unsaved changes'
            : `${unsavedChangeCount} unsaved ${unsavedChangeCount === 1 ? 'change' : 'changes'}`}
        </p>
      </header>

      {/* Outside the header: a sticky element can't leave its parent. */}
      <div className="sync-bar">
        <SyncStatus status={sync.status} />
      </div>
      {sync.conflict && (
        <ConflictDialog conflict={sync.conflict} onResolve={sync.resolveConflict} />
      )}

      <Stepper
        currentStep={workflowStep}
        hasDataset={Boolean(dataset)}
        onStepChange={builder.goToStep}
      />

      {draft.datasetKey && !dataset && (
        <p className="error">
          This dashboard's data is no longer available. Choose another dataset.
        </p>
      )}

      {workflowStep === 1 && (
        <DatasetStep
          datasets={datasets}
          selectedKey={dataset?.key}
          onChoose={handleChooseDataset}
          onNext={() => builder.goToStep(2)}
        />
      )}
      {workflowStep === 2 && <ArrangeStep builder={builder} fields={dataset.fields} />}
      {workflowStep === 3 && <ReviewStep builder={builder} />}
    </section>
  );
}
