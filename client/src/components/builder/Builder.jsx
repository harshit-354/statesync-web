import { useBuilder } from '../../hooks/useBuilder.js';
import DatasetStep from './DatasetStep.jsx';
import Stepper from './Stepper.jsx';

export default function Builder({ dashboard, datasets }) {
  const builder = useBuilder(dashboard);
  const { state, saved, unsavedChangeCount } = builder;
  const { workflowStep, draft } = state;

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
        hasDataset={Boolean(draft.datasetKey)}
        onStepChange={builder.goToStep}
      />

      {workflowStep === 1 && (
        <DatasetStep
          datasets={datasets}
          selectedKey={draft.datasetKey}
          onChoose={builder.chooseDataset}
          onNext={() => builder.goToStep(2)}
        />
      )}
    </section>
  );
}
