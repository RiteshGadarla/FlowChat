import BarChartViz from "./charts/BarChartViz";
import LineChartViz from "./charts/LineChartViz";
import AreaChartViz from "./charts/AreaChartViz";
import ScatterViz from "./charts/ScatterViz";
import PieChartViz from "./charts/PieChartViz";
import HistogramViz from "./charts/HistogramViz";
import ForecastChartViz from "./charts/ForecastChartViz";
import DataTable from "./DataTable";
import KpiCard from "./KpiCard";
import { useState } from "react";
import { Maximize2, X } from "lucide-react";
import ChartExplainModal from "./ChartExplainModal";

export default function ChartRenderer({ config, chartId }) {
  const [isExpanded, setIsExpanded] = useState(false);

  let {
    chartType,
    data,
    xKey,
    yKey,
    nameKey,
    value,
    title,
    explanation,
    insight
  } = config;

  // Auto-reshape (unpivot) data if the LLM returns a single row with multiple numeric columns
  // but recommends a category/value chart like a bar or pie chart.
  if (
    data &&
    data.length === 1 &&
    typeof data[0] === 'object' &&
    (chartType === 'bar' || chartType === 'pie' || chartType === 'line' || chartType === 'area')
  ) {
    const row = data[0];
    const targetX = xKey || nameKey || 'metric';
    const targetY = yKey || 'value';
    
    // If the expected keys don't exist in the data row, we must unpivot it
    if (!(targetX in row) && !(targetY in row)) {
      data = Object.entries(row).map(([k, v]) => ({
        [targetX]: k,
        [targetY]: v
      }));
      xKey = targetX;
      yKey = targetY;
    }
  }

  const renderChart = () => {

    switch (chartType) {

      case "bar":
        return <BarChartViz data={data} xKey={xKey} yKey={yKey} />;

      case "line":
        return <LineChartViz data={data} xKey={xKey} yKey={yKey} />;

      case "area":
        return <AreaChartViz data={data} xKey={xKey} yKey={yKey} />;

    case "scatter":
      return <ScatterViz data={data} xKey={xKey} yKey={yKey}/>

      case "pie":
        return <PieChartViz data={data} nameKey={xKey} valueKey={yKey} />;

      case "histogram":
        return <HistogramViz data={data} xKey={xKey} />;

      case "table":
        return <DataTable data={data} />;

      case "kpi":
        return <KpiCard title={nameKey} value={value} />;

      case "forecast":
        return <ForecastChartViz data={data} xKey={xKey} yKey={yKey} />;

      default:
        return <div style={{ color: "#e4e4e7" }}>Unsupported chart</div>;
    }
  };

  return (
    <>
      <div
        data-chart-id={chartId}
        style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px', position: 'relative' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {title && <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#e4e4e7', margin: 0, textTransform: 'capitalize' }}>{title}</h3>}
          {chartType !== 'table' && chartType !== 'kpi' && (
            <button
              onClick={() => setIsExpanded(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onMouseOver={(e) => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = '#27272a'; }}
              onMouseOut={(e) => { e.currentTarget.style.color = '#a1a1aa'; e.currentTarget.style.background = 'transparent'; }}
              title="Expand Chart"
            >
              <Maximize2 size={16} />
            </button>
          )}
        </div>
        {renderChart()}
      </div>

      <ChartExplainModal
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        title={title}
        explanation={explanation}
        insight={insight}
      >
        {renderChart()}
      </ChartExplainModal>
    </>
  );
}