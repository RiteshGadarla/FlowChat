import {
  LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, Brush, Legend
} from "recharts";

import { smartChartLayout } from "../../utils/smartChartLayout";

// ── Custom X-axis tick ────────────────────────────────────────────────────────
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

// ── Calendar lookup tables ────────────────────────────────────────────────────
const MONTH_ORDER = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec"
];
const DAY_ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function calendarIndex(raw) {
  const s = String(raw ?? "").toLowerCase().trim().slice(0, 3);
  const m = MONTH_ORDER.indexOf(s);
  if (m !== -1) return { type: "month", idx: m };
  const d = DAY_ORDER.indexOf(s);
  if (d !== -1) return { type: "day", idx: d };
  return null;
}

// ── Sort ──────────────────────────────────────────────────────────────────────
/**
 * Sort rows by xKey using this priority:
 *  1. Calendar month names  (Jan…Dec)
 *  2. Calendar day names    (Sun…Sat / Mon…Sun)
 *  3. Parseable dates
 *  4. Pure numbers
 *  5. Lexicographic fallback
 *
 * All rows must belong to the same "type" for calendar/numeric to apply;
 * mixed types fall through to lexicographic.
 */
function sortByXKey(data, xKey) {
  if (data.length === 0) return data;

  // Detect dominant type from the first non-null value
  const sample = String(data.find(r => r[xKey] != null)?.[xKey] ?? "");

  // Month?
  const calSample = calendarIndex(sample);
  if (calSample) {
    const type = calSample.type;
    return [...data].sort((a, b) => {
      const ai = calendarIndex(a[xKey]);
      const bi = calendarIndex(b[xKey]);
      if (ai?.type === type && bi?.type === type) return ai.idx - bi.idx;
      return String(a[xKey]).localeCompare(String(b[xKey]));
    });
  }

  // Date string?
  const sampleDate = new Date(sample);
  if (!isNaN(sampleDate)) {
    return [...data].sort((a, b) => {
      const ad = new Date(a[xKey]);
      const bd = new Date(b[xKey]);
      if (!isNaN(ad) && !isNaN(bd)) return ad - bd;
      return String(a[xKey]).localeCompare(String(b[xKey]));
    });
  }

  // Numeric?
  if (!isNaN(Number(sample))) {
    return [...data].sort((a, b) => {
      const an = Number(a[xKey]);
      const bn = Number(b[xKey]);
      if (!isNaN(an) && !isNaN(bn)) return an - bn;
      return String(a[xKey]).localeCompare(String(b[xKey]));
    });
  }

  // Lexicographic
  return [...data].sort((a, b) =>
    String(a[xKey] ?? "").localeCompare(String(b[xKey] ?? ""))
  );
}

// ── Duplicate merge ───────────────────────────────────────────────────────────
function mergeDuplicates(data, xKey, yKey) {
  const map = new Map();
  data.forEach(row => {
    const key = String(row[xKey] ?? "");
    const yVal = row[yKey];
    if (map.has(key)) {
      const prev = map.get(key);
      const prevY = prev[yKey];
      if (typeof prevY === "number" && typeof yVal === "number") {
        map.set(key, { ...prev, [yKey]: prevY + yVal });
      } else {
        map.set(key, { ...prev, [yKey]: `${prevY} / ${yVal}` });
      }
    } else {
      map.set(key, { ...row });
    }
  });
  return Array.from(map.values());
}

// ── Null normalisation ────────────────────────────────────────────────────────
function normaliseNulls(data, yKey) {
  return data.map(row => {
    const y = row[yKey];
    const invalid = y == null || (typeof y === "number" && isNaN(y));
    return { ...row, [yKey]: invalid ? null : y };
  });
}

// ── Segment builder ───────────────────────────────────────────────────────────
/**
 * Split data into runs of consecutive non-null y values.
 * Each segment is { indices: [...], isolated: bool }
 * isolated = only one point (no neighbour to draw a line to).
 */
function buildSegments(data, yKey) {
  const segments = [];
  let run = [];

  const flush = () => {
    if (run.length > 0) {
      segments.push({ indices: [...run], isolated: run.length === 1 });
      run = [];
    }
  };

  data.forEach((row, i) => {
    if (row[yKey] !== null) {
      run.push(i);
    } else {
      flush();
    }
  });
  flush();

  return segments;
}

/**
 * For a given segment, return a full-length array where only segment indices
 * have real values, the rest are null — so Recharts renders only those points.
 */
function segmentData(data, yKey, indices) {
  const indexSet = new Set(indices);
  return data.map((row, i) => ({
    ...row,
    [yKey]: indexSet.has(i) ? row[yKey] : null,
  }));
}

// ── Component ────────────────────────────────────────────────────────────────
export default function LineChartViz({ data, xKey, yKey }) {

  if (!data || data.length === 0)
    return <div style={{ color: "#888" }}>No data</div>;

  // 1. Merge duplicate x labels → 2. Sort → 3. Normalise nulls
  const processed = normaliseNulls(
    sortByXKey(
      mergeDuplicates(data, xKey, yKey),
      xKey
    ),
    yKey
  );

  const layout = smartChartLayout(processed, xKey, yKey);

  // Build segments: each will become its own <Line>
  const segments = buildSegments(processed, yKey);

  return (
    <div style={{ overflowX: layout.scroll ? "auto" : "hidden" }}>

      <LineChart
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
          tick={<WrappedXAxisTick angle={layout.rotateLabels ? -45 : 0} />}
        />

        <YAxis
          tickFormatter={layout.formatNumber}
          width={55}
        />

        <Tooltip
          contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7' }}
          formatter={(value) => value == null ? "N/A" : value}
        />

        <Legend wrapperStyle={{ color: '#e4e4e7' }} />

        {/*
          One <Line> per consecutive segment.
          - Multi-point segments: line + dot
          - Isolated single points: dot only (strokeWidth=0, dot always shown)
        */}
        {segments.map(({ indices, isolated }, segIdx) => {
          const segData = segmentData(processed, yKey, indices);
          return (
            <Line
              key={segIdx}
              data={segData}
              type="monotone"
              dataKey={yKey}
              stroke="#10b981"
              strokeWidth={isolated ? 0 : 3}   // no line for isolated dots
              dot={
                isolated
                  ? { r: 5, fill: "#10b981", stroke: "#fff", strokeWidth: 1.5 }
                  : processed.length < 60
                    ? { r: 3, fill: "#10b981" }
                    : false
              }
              activeDot={{ r: 6 }}
              isAnimationActive={false}
              legendType="none"
              connectNulls={false}
            />
          );
        })}

        {layout.enableBrush && <Brush dataKey={xKey} />}

      </LineChart>

    </div>
  );
}