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

      {workflowStep === 1 && (
        <DatasetStep
          datasets={datasets}
          selectedKey={dataset?.key}
          onChoose={builder.chooseDataset}
          onNext={() => builder.goToStep(2)}
        />
      )}
      {workflowStep === 2 && <ArrangeStep builder={builder} fields={dataset.fields} />}
      {workflowStep === 3 && <ReviewStep builder={builder} />}
    </section>
  );
}
