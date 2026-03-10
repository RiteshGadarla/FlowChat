import {
  ScatterChart, Scatter, XAxis, YAxis,
  Tooltip, CartesianGrid, ZAxis, Legend
} from "recharts";

import { smartChartLayout } from "../../utils/smartChartLayout";

export default function ScatterViz({ data, xKey, yKey }) {

  const layout = smartChartLayout(data, xKey, yKey);

  // Determine if xKey is numeric. 
  // We check the first non-null value because DBs often return numbers as strings.
  const sampleValue = data.find(d => d[xKey] != null)?.[xKey];
  const isXNumeric = sampleValue !== undefined && !isNaN(Number(sampleValue)) && typeof Number(sampleValue) === 'number';

  return (
    <div style={{ overflowX: layout.scroll ? "auto" : "hidden" }}>

      <ScatterChart
        width={layout.width}
        height={layout.height}
        margin={{ top: 10, right: 30, left: 10, bottom: layout.xAxisHeight }}
      >

        <CartesianGrid strokeDasharray="3 3" stroke="#333" />

        <XAxis
          dataKey={xKey}
          type={isXNumeric ? "number" : "category"}
          name={xKey}
          angle={layout.rotateLabels && !isXNumeric ? -45 : 0}
          textAnchor="end"
          height={layout.xAxisHeight}
          tick={{ fontSize: 11, fill: "#a1a1aa" }}
          tickFormatter={val => {
            const s = String(val);
            return s.length > 14 ? s.slice(0, 13) + "…" : s;
          }}
        />

        <YAxis
          dataKey={yKey}
          type="number"
          name={yKey}
          tickFormatter={layout.formatNumber}
          width={55}
        />

        <ZAxis range={[40, 40]} />

        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }} cursor={{ strokeDasharray: "3 3", stroke: "#555" }} />

        <Legend 
            verticalAlign="top" 
            height={36} 
            wrapperStyle={{ color: '#e4e4e7', paddingBottom: '10px' }} 
        />

        <Scatter data={data} fill="#6366f1" />

      </ScatterChart>

    </div>
  );
}