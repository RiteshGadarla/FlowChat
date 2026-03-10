import {
  BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, Brush, Cell, ReferenceLine, Legend
} from "recharts";

import { smartChartLayout } from "../../utils/smartChartLayout";

const WrappedYAxisTick = ({ x, y, payload }) => {
  const maxChars = 22;
  const words = String(payload.value).split(" ");
  const lines = [];
  let current = "";

  words.forEach(word => {
    if ((current + word).length > maxChars) {
      if (current) lines.push(current.trim());
      current = word + " ";
    } else {
      current += word + " ";
    }
  });
  if (current.trim()) lines.push(current.trim());

  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="end" fill="#888" fontSize={12}>
        {lines.map((line, index) => (
          <tspan key={index} x="0" dy={index === 0 ? 0 : 14}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
};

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

/** Merge duplicate xKey rows by summing numeric yKey; drop null/NaN y rows. */
function prepareData(data, xKey, yKey) {
  const map = new Map();

  data.forEach(row => {
    const yRaw = row[yKey];
    if (yRaw == null || (typeof yRaw === "number" && isNaN(yRaw))) return;

    const key = String(row[xKey] ?? "");
    const yNum = Number(yRaw);

    if (map.has(key)) {
      const prev = map.get(key);
      map.set(key, {
        ...prev,
        [yKey]: !isNaN(yNum) ? prev[yKey] + yNum : prev[yKey],
      });
    } else {
      map.set(key, { ...row, [yKey]: !isNaN(yNum) ? yNum : yRaw });
    }
  });

  return Array.from(map.values());
}

/**
 * Compute a Y-axis domain that:
 *  - Always keeps 0 visible when there are mixed pos+neg values
 *  - Makes the minimum value have a visible bar (doesn't anchor to 0 when all positive)
 *  - Handles wildly different magnitudes gracefully on a linear scale
 */
function computeDomain(minValue, maxValue) {
  const hasMixed = minValue < 0 && maxValue > 0;

  if (hasMixed) {
    // Ensure 0 is always included; pad both sides
    return [minValue * 1.15, maxValue * 1.15];
  }

  if (minValue >= 0) {
    // All positive — start axis near the min so small bars are visible
    // Use 0 as floor only when min is 0; otherwise pad down from min
    const floor = minValue === 0 ? 0 : minValue * 0.85;
    return [floor, maxValue * 1.15];
  }

  // All negative — end near 0 (or max if max < 0)
  return [minValue * 1.15, Math.min(maxValue * 0.85, 0)];
}

export default function BarChartViz({ data, xKey, yKey }) {

  if (!data || data.length === 0)
    return <div style={{ color: "#888" }}>No data</div>;

  const processed = prepareData(data, xKey, yKey);

  if (processed.length === 0)
    return <div style={{ color: "#888" }}>No valid data to display</div>;

  const layout = smartChartLayout(processed, xKey, yKey);

  const hasMixed = layout.minValue < 0 && layout.maxValue > 0;

  // Log scale: use when all-positive values span > 100× (e.g. 12000 alongside 1.2T)
  // Domain must be strictly positive for log scale; pad to nearest power-of-10 boundary
  const useLog = layout.useLogScale && !hasMixed;
  const logDomain = useLog
    ? [
      Math.pow(10, Math.floor(Math.log10(layout.minValue))),   // floor to decade
      Math.pow(10, Math.ceil(Math.log10(layout.maxValue))),    // ceil  to decade
    ]
    : null;

  const yDomain = useLog ? logDomain : computeDomain(layout.minValue, layout.maxValue);

  return (
    <div style={{ overflowX: layout.scroll ? "auto" : "hidden", overflowY: "visible" }}>

      <BarChart
        width={layout.width}
        height={layout.height}
        data={processed}
        layout={layout.verticalLayout ? "vertical" : "horizontal"}
        margin={
          layout.verticalLayout
            ? { top: 10, right: 30, left: 10, bottom: 10 }
            : { top: 10, right: 30, left: 10, bottom: layout.xAxisHeight }
        }
      >

        <CartesianGrid strokeDasharray="3 3" stroke="#333" />

        {layout.verticalLayout ? (
          <>
            <XAxis
              type="number"
              tickFormatter={layout.formatNumber}
              scale={useLog ? "log" : "auto"}
              domain={yDomain}
              allowDataOverflow={useLog}
              tickCount={useLog ? 8 : 6}
            />
            <YAxis
              type="category"
              dataKey={xKey}
              width={layout.yAxisWidth}
              tick={<WrappedYAxisTick />}
              minTickGap={15}
            />
          </>
        ) : (
          <>
            <XAxis
              dataKey={xKey}
              minTickGap={15}
              height={layout.xAxisHeight}
              tick={<WrappedXAxisTick angle={layout.rotateLabels ? -45 : 0} />}
            />
            <YAxis
              tickFormatter={layout.formatNumber}
              scale={useLog ? "log" : "auto"}
              domain={yDomain}
              allowDataOverflow={useLog}
              tickCount={useLog ? 8 : 6}
              width={60}
            />
          </>
        )}

        {/* Zero baseline when chart has both positive and negative values */}
        {hasMixed && (
          <ReferenceLine
            y={0}
            stroke="#555"
            strokeWidth={1.5}
          />
        )}

        <Tooltip
          contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }}
          formatter={(value) =>
            value == null ? "N/A" : layout.formatNumber(value)
          }
        />

        <Legend wrapperStyle={{ color: '#e4e4e7' }} />

        <Bar dataKey={yKey} fill="#6366f1" barSize={layout.barSize}>
          {processed.map((entry, index) => (
            <Cell
              key={index}
              fill={Number(entry[yKey]) < 0 ? "#ef4444" : "#6366f1"}
            />
          ))}
        </Bar>

        {layout.enableBrush && <Brush dataKey={xKey} />}

      </BarChart>

      {useLog && (
        <p style={{ margin: "4px 0 0 8px", fontSize: 11, color: "#aaa" }}>
          ⚠ Y-axis uses logarithmic scale — values span multiple orders of magnitude
        </p>
      )}

    </div>
  );
}