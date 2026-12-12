export const STEPS = ['Choose data', 'Arrange widgets', 'Review & publish'];

export default function Stepper({ currentStep, hasDataset, onStepChange }) {
  return (
    <ol className="stepper">
      {STEPS.map((label, index) => {
        const step = index + 1;
        return (
          <li key={label}>
            <button
              type="button"
              className="step-button"
              aria-current={step === currentStep ? 'step' : undefined}
              // Widgets and charts need a dataset to show anything.
              disabled={step > 1 && !hasDataset}
              onClick={() => onStepChange(step)}
            >
              {step}. {label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
