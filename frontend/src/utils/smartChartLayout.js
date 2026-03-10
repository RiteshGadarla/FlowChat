export function smartChartLayout(data, xKey, yKey) {

  if (!data || data.length === 0)
    return { width: 600, height: 400, rotateLabels: false, verticalLayout: false, scroll: false, enableBrush: false, barSize: 30, yAxisWidth: 80, maxValue: 0, minValue: 0, xAxisHeight: 30, formatNumber: v => v };

  const count = data.length;

  const maxLabelLength = Math.max(
    ...data.map(d => String(d[xKey] ?? "").length)
  );

  const numericValues = data
    .map(d => Number(d[yKey]))
    .filter(v => !isNaN(v));

  const maxValue = numericValues.length ? Math.max(...numericValues) : 0;
  const minValue = numericValues.length ? Math.min(...numericValues) : 0;

  // Rotate labels when there are many items OR labels are long
  const rotateLabels = count > 12 || maxLabelLength > 10;

  // Switch to vertical (horizontal bar) layout when labels are very long or data is huge
  const verticalLayout = count > 25 || maxLabelLength > 20;

  // Dynamic width: wider as data grows; vertical layout gets extra room for label axis
  const width = verticalLayout
    ? Math.max(700, 900)
    : Math.max(count * 80, 600);

  // Dynamic height based on data count
  const height = verticalLayout
    ? Math.max(Math.min(count * 38, 1200), 400)
    : 400;

  const scroll = !verticalLayout && count > 20;
  const enableBrush = count > 30;

  const barSize = Math.max(10, Math.min(45, 600 / count));

  // Y-axis width for vertical bar charts (where label is on the Y axis)
  const longestLabel = maxLabelLength;
  const yAxisWidth = Math.min(280, Math.max(80, longestLabel * 7));

  // Bottom margin for rotated X-axis labels (depends on label length)
  const xAxisHeight = rotateLabels
    ? Math.min(120, Math.max(60, maxLabelLength * 5))
    : 30;

  // Scale-aware formatter: uses absolute value to pick suffix so it works on log ticks too
  const absMax = Math.max(Math.abs(maxValue), Math.abs(minValue));
  const formatNumber = (value) => {
    const abs = Math.abs(Number(value));
    if (abs >= 1_000_000_000_000) return (value / 1_000_000_000_000).toFixed(1) + "T";
    if (abs >= 1_000_000_000)     return (value / 1_000_000_000).toFixed(1) + "B";
    if (abs >= 1_000_000)         return (value / 1_000_000).toFixed(1) + "M";
    if (abs >= 1_000)             return (value / 1_000).toFixed(1) + "K";
    return Number.isInteger(value) ? value : Number(value).toFixed(2);
  };

  // Log scale is appropriate when all values are positive and span > 100×
  const allPositive = minValue > 0;
  const useLogScale = allPositive && maxValue / minValue > 100;

  return {
    width,
    height,
    rotateLabels,
    verticalLayout,
    scroll,
    enableBrush,
    barSize,
    yAxisWidth,
    xAxisHeight,
    maxValue,
    minValue,
    useLogScale,
    formatNumber
  };
}