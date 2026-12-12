import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const formatNumber = (value) => value.toLocaleString();
const compactNumber = new Intl.NumberFormat(undefined, { notation: 'compact' });
// Long axis labels such as 80,000 would squeeze the chart, so show 80K.
const formatTick = (value) => (value >= 1_000 ? compactNumber.format(value) : formatNumber(value));

// Draws one widget from the dataset's rows.
export default function WidgetChart({ widget, dataset }) {
  const { rows, labelField } = dataset;
  const fieldLabel = dataset.fields.find((field) => field.key === widget.field)?.label;

  if (!fieldLabel || rows.length === 0) return <p className="muted">No data for this field.</p>;

  if (widget.type === 'kpi') {
    // The latest value, not a total: adding up "average reply time" means nothing.
    const latest = rows[rows.length - 1];
    return (
      <>
        <p className="kpi-value">{formatNumber(latest[widget.field])}</p>
        <p className="muted">
          {fieldLabel}, {latest[labelField]}
        </p>
      </>
    );
  }

  if (widget.type === 'table') {
    return (
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col" className="capitalize">
              {labelField}
            </th>
            <th scope="col">{fieldLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[labelField]}>
              <th scope="row">{row[labelField]}</th>
              <td>{formatNumber(row[widget.field])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  const isBar = widget.type === 'bar';
  const Chart = isBar ? BarChart : LineChart;

  return (
    <>
      <p className="muted">{fieldLabel}</p>
      <ResponsiveContainer width="100%" height={220}>
        {/* title is the name a screen reader announces for the chart. */}
        <Chart
          title={`${widget.title}: ${fieldLabel}`}
          data={rows}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey={labelField} tickLine={false} stroke="var(--muted)" fontSize={12} />
          <YAxis
            tickFormatter={formatTick}
            tickLine={false}
            axisLine={false}
            stroke="var(--muted)"
            fontSize={12}
            width={48}
          />
          <Tooltip formatter={formatNumber} itemStyle={{ color: 'var(--text)' }} />
          {/* No animation: the preview redraws while the user is editing. */}
          {isBar ? (
            <Bar
              dataKey={widget.field}
              name={fieldLabel}
              fill="var(--primary)"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ) : (
            <Line
              dataKey={widget.field}
              name={fieldLabel}
              stroke="var(--primary)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          )}
        </Chart>
      </ResponsiveContainer>
    </>
  );
}
