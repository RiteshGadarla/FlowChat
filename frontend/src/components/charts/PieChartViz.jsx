import { PieChart, Pie, Tooltip, Cell, Legend, ResponsiveContainer } from "recharts";

const COLORS = [
  "#6366f1", "#10b981", "#f59e0b",
  "#ef4444", "#8b5cf6", "#14b8a6",
  "#ec4899", "#84cc16"
];

// Custom legend renderer that wraps/truncates long names
const renderCustomLegend = (props) => {
  const { payload } = props;
  return (
    <ul style={{
      display: "flex",
      flexWrap: "wrap",
      gap: "8px 16px",
      justifyContent: "center",
      listStyle: "none",
      padding: "8px 0 0",
      margin: 0,
      fontSize: 12,
      maxWidth: "100%",
      color: "#e4e4e7"
    }}>
      {payload.map((entry, index) => {
        const label = String(entry.value ?? "");
        const display = label.length > 24 ? label.slice(0, 23) + "…" : label;
        return (
          <li key={index} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{
              display: "inline-block",
              width: 10, height: 10,
              borderRadius: "50%",
              background: entry.color,
              flexShrink: 0
            }} />
            <span title={label}>{display}</span>
          </li>
        );
      })}
    </ul>
  );
};

// Custom label on pie slices — show only for slices > 5% share
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export default function PieChartViz({ data, nameKey, valueKey }) {

  if (!data || data.length === 0)
    return <div>No data</div>;

  let processedData = data;

  if (data.length > 8) {
    const sorted = [...data].sort((a, b) => b[valueKey] - a[valueKey]);
    const top = sorted.slice(0, 7);
    const otherValue = sorted.slice(7).reduce((sum, d) => sum + d[valueKey], 0);
    processedData = [
      ...top,
      { [nameKey]: "Other", [valueKey]: otherValue }
    ];
  }

  // Dynamic sizing: grow with number of slices
  const baseSize = Math.max(360, Math.min(processedData.length * 55, 520));
  const outerRadius = Math.floor(baseSize * 0.33);

  return (
    <div style={{ width: "100%", minHeight: baseSize + 80 }}>
      <ResponsiveContainer width="100%" height={baseSize + 80}>
        <PieChart>

          <Pie
            data={processedData}
            dataKey={valueKey}
            nameKey={nameKey}
            outerRadius={outerRadius}
            labelLine={false}
            label={renderCustomLabel}
          >
            {processedData.map((entry, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>

          <Tooltip
            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }}
            formatter={(value, name) => [value, String(name).length > 30 ? String(name).slice(0, 29) + "…" : name]}
          />

          <Legend content={renderCustomLegend} />

        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}