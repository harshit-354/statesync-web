import FormField from '../FormField.jsx';

const TYPE_LABELS = {
  kpi: 'KPI (latest value)',
  bar: 'Bar chart',
  line: 'Line chart',
  table: 'Table',
};

// Every keystroke goes straight into the draft, so there is no separate
// "apply" step and nothing typed here can be forgotten.
export default function WidgetEditor({ widget, fields, onChange }) {
  return (
    <>
      <h2>Edit widget</h2>
      <FormField
        label="Title"
        name="widget-title"
        value={widget.title}
        onChange={(event) => onChange({ title: event.target.value })}
        maxLength={100}
        error={widget.title.trim() ? null : 'Title is required'}
      />
      <div className="form-field">
        <label htmlFor="widget-type">Type</label>
        <select
          id="widget-type"
          value={widget.type}
          onChange={(event) => onChange({ type: event.target.value })}
        >
          {Object.entries(TYPE_LABELS).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="widget-field">Field</label>
        <select
          id="widget-field"
          value={widget.field}
          onChange={(event) => onChange({ field: event.target.value })}
        >
          {fields.map((field) => (
            <option key={field.key} value={field.key}>
              {field.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
