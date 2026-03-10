import {
  AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, Brush, Legend
} from "recharts";

import { smartChartLayout } from "../../utils/smartChartLayout";

// Custom X-axis tick with truncation for readability
const WrappedXAxisTick = ({ x, y, payload, angle }) => {
  const maxChars = 16;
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

export default function AreaChartViz({ data, xKey, yKey }) {

  const layout = smartChartLayout(data, xKey, yKey);

  return (
    <div style={{ overflowX: layout.scroll ? "auto" : "hidden" }}>

      <AreaChart
        width={layout.width}
        height={layout.height}
        data={data}
        margin={{ top: 10, right: 30, left: 10, bottom: layout.xAxisHeight }}
      >

        <CartesianGrid strokeDasharray="3 3" stroke="#333" />

        <XAxis
          dataKey={xKey}
          minTickGap={15}
          height={layout.xAxisHeight}
          tick={<WrappedXAxisTick angle={layout.rotateLabels ? -45 : 0} />}
        />

        <YAxis
          tickFormatter={layout.formatNumber}
          width={55}
        />

        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }} />

        <Legend wrapperStyle={{ color: '#e4e4e7' }} />

        <Area
          type="monotone"
          dataKey={yKey}
          stroke="#6366f1"
          fill="#6366f1"
          fillOpacity={0.3}
        />

        {layout.enableBrush && <Brush dataKey={xKey} />}

      </AreaChart>

    </div>
  );
}