import {
  BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend
} from "recharts";

// Custom X-axis tick with truncation
const WrappedXAxisTick = ({ x, y, payload, angle }) => {
  const maxChars = 14;
  const label = String(payload.value ?? "");
  const display = label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label;

  return (
    <g transform={`translate(${x},${y})`}>
      <title>{label}</title>
      <text
        transform={`rotate(${angle})`}
        textAnchor="end"
        fill="#a1a1aa"
        fontSize={11}
        dy={4}
      >
        {display}
      </text>
    </g>
  );
};

export default function HistogramViz({ data, xKey }) {

  if (!data || data.length === 0)
    return <div>No data</div>;

  const counts = {};
  data.forEach(d => {
    const val = d[xKey];
    counts[val] = (counts[val] || 0) + 1;
  });

  const histData = Object.entries(counts).map(([k, v]) => ({
    value: k,
    count: v
  }));

  const count = histData.length;
  const maxLabelLength = Math.max(...histData.map(d => String(d.value).length));
  const rotateLabels = count > 12 || maxLabelLength > 10;
  const xAxisHeight = rotateLabels
    ? Math.min(120, Math.max(60, maxLabelLength * 5))
    : 30;

  // Dynamic width and height
  const width = Math.max(count * 70, 600);
  const height = 400;

  return (
    <div style={{ overflowX: count > 20 ? "auto" : "hidden" }}>

      <BarChart
        width={width}
        height={height}
        data={histData}
        margin={{ top: 10, right: 20, left: 10, bottom: xAxisHeight }}
      >

        <CartesianGrid strokeDasharray="3 3" stroke="#333" />

        <XAxis
          dataKey="value"
          minTickGap={15}
          height={xAxisHeight}
          tick={<WrappedXAxisTick angle={rotateLabels ? -45 : 0} />}
        />

        <YAxis allowDecimals={false} width={45} />

        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }} />

        <Legend wrapperStyle={{ color: '#e4e4e7' }} />

        <Bar dataKey="count" fill="#6366f1" />

      </BarChart>

    </div>
  );
}