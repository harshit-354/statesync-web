import { useBuilder } from '../../hooks/useBuilder.js';
import ArrangeStep from './ArrangeStep.jsx';
import DatasetStep from './DatasetStep.jsx';
import ReviewStep from './ReviewStep.jsx';
import Stepper from './Stepper.jsx';

export default function Builder({ dashboard, datasets }) {
  const builder = useBuilder(dashboard);
  const { state, saved, unsavedChangeCount } = builder;
  const { workflowStep, draft } = state;
  // Undefined until step 1 is done, or if the saved dataset no longer exists.
  const dataset = datasets.find((item) => item.key === draft.datasetKey);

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

      <Stepper
        currentStep={workflowStep}
        hasDataset={Boolean(dataset)}
        onStepChange={builder.goToStep}
      />

      {draft.datasetKey && !dataset && (
        <p className="error">This dashboard's data is no longer available. Choose another dataset.</p>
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
