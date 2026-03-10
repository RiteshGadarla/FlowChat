import React from "react";
import {
  ComposedChart, Line, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, Brush, Legend
} from "recharts";
import { smartChartLayout } from "../../utils/smartChartLayout";

export default function ForecastChartViz({ data, xKey, yKey }) {
  if (!data || data.length === 0)
    return <div style={{ color: "#888" }}>No data</div>;

  const lowerBoundKey = `${yKey}_lower_bound`;
  const upperBoundKey = `${yKey}_upper_bound`;

  // Pre-process data for Recharts Area range (dataKey={[min, max]})
  const processed = data.map(row => {
    const r = { ...row };
    if (r[lowerBoundKey] != null && r[upperBoundKey] != null) {
      r[`${yKey}_range`] = [r[lowerBoundKey], r[upperBoundKey]];
      r[`${yKey}_forecast`] = r[yKey]; // The predicted value
      r[yKey] = null; // nullify historical yKey for these future rows so lines don't connect improperly
    } else {
      r[`${yKey}_actual`] = r[yKey];
    }
    return r;
  });

  // Sort by date appropriately (basic string/date sort)
  processed.sort((a, b) => new Date(a[xKey]) - new Date(b[xKey]));
  
  const layout = smartChartLayout(processed, xKey, yKey);

  return (
    <div style={{ overflowX: layout.scroll ? "auto" : "hidden" }}>
      <ComposedChart
        width={layout.width}
        height={layout.height}
        data={processed}
        margin={{ top: 10, right: 30, left: 10, bottom: layout.xAxisHeight }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
        <XAxis
          dataKey={xKey}
          minTickGap={15}
          height={layout.xAxisHeight}
          angle={layout.rotateLabels ? -45 : 0}
          textAnchor={layout.rotateLabels ? "end" : "middle"}
          tick={{ fill: '#a1a1aa', fontSize: 11 }}
        />
        <YAxis
          tickFormatter={layout.formatNumber}
          width={55}
          tick={{ fill: '#a1a1aa', fontSize: 11 }}
        />
        <Tooltip
          contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }}
          formatter={(value, name) => {
            if (Array.isArray(value)) {
              return [`${layout.formatNumber(value[0])} - ${layout.formatNumber(value[1])}`, "Confidence Interval"];
            }
            if (name === `${yKey}_actual`) return [layout.formatNumber(value), "Actual Data"];
            if (name === `${yKey}_forecast`) return [layout.formatNumber(value), "Forecast"];
            return [value, name];
          }}
        />
        <Legend wrapperStyle={{ color: '#e4e4e7' }} />
        
        {/* Historical Data Line */}
        <Line
          type="monotone"
          dataKey={`${yKey}_actual`}
          name="Actual Data"
          stroke="#3b82f6"
          strokeWidth={3}
          dot={{ r: 3, fill: "#3b82f6", strokeWidth: 0 }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
          connectNulls={false}
        />

        {/* Confidence Interval Area */}
        <Area
          type="monotone"
          dataKey={`${yKey}_range`}
          name="Confidence Interval"
          fill="#10b981"
          stroke="none"
          fillOpacity={0.2}
          isAnimationActive={false}
          connectNulls={true}
        />

        {/* Forecast Line */}
        <Line
          type="monotone"
          dataKey={`${yKey}_forecast`}
          name="Forecast"
          stroke="#10b981"
          strokeWidth={3}
          strokeDasharray="5 5"
          dot={{ r: 3, fill: "#10b981", strokeWidth: 0 }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
          connectNulls={true}
        />
        
        {layout.enableBrush && <Brush dataKey={xKey} />}
      </ComposedChart>
    </div>
  );
}
