import ChartRenderer from "./components/ChartRenderer";

const Section = ({ title, subtitle, children }) => (
  <section style={{ marginBottom: 48 }}>
    <h2 style={{ margin: "0 0 4px", fontSize: 20 }}>{title}</h2>
    {subtitle && (
      <p style={{ margin: "0 0 16px", color: "#777", fontSize: 13 }}>
        {subtitle}
      </p>
    )}
    {children}
  </section>
);

//////////////////////////
// BAR TEST DATASETS
//////////////////////////

const barNegative = [
  { category: "Product A", profit: 120000 },
  { category: "Product B", profit: -45000 },
  { category: "Product C", profit: 83000 },
  { category: "Product D", profit: -12000 },
];

const barZero = [
  { item: "Alpha", value: 0 },
  { item: "Beta", value: 0 },
  { item: "Gamma", value: 0 },
];

const barDuplicate = [
  { region: "North", revenue: 200 },
  { region: "North", revenue: 300 },
  { region: "South", revenue: 250 },
  { region: "South", revenue: 180 },
];

const barHugeNumbers = [
  { company: "Company A", revenue: 1_200_000_000 },
  { company: "Company B", revenue: 980_000_000_000 },
  { company: "Company C", revenue: 12000 },
];

const barDecimals = [
  { product: "Item A", value: 10.4 },
  { product: "Item B", value: 15.2 },
  { product: "Item C", value: 7.8 },
];

const barLarge = Array.from({ length: 60 }, (_, i) => ({
  item: `Item-${i + 1}`,
  value: Math.floor(Math.random() * 1000),
}));

//////////////////////////
// LINE TEST DATASETS
//////////////////////////

const lineNormal = [
  { month: "Jan", sales: 200 },
  { month: "Feb", sales: 320 },
  { month: "Mar", sales: 280 },
  { month: "Apr", sales: 430 },
];

const lineUnsorted = [
  { month: "Mar", sales: 280 },
  { month: "Jan", sales: 200 },
  { month: "Apr", sales: 430 },
  { month: "Feb", sales: 320 },
];

const lineSingle = [{ day: "Monday", value: 120 }];

const lineFlat = [
  { day: "Mon", value: 100 },
  { day: "Tue", value: 100 },
  { day: "Wed", value: 100 },
  { day: "Thu", value: 100 },
];

const lineDates = [
  { date: "2025-01-01", value: 100 },
  { date: "2025-02-01", value: 100000000000 },
  { date: "2025-03-01", value: 120 },
  { date: "2025-04-01", value: 190 },
];
const lineMissing = [
  { month: "Jan", sales: 200 },
  { month: "Feb", sales: 300 },
  { month: "Mar", sales: 280 },
  { month: "Apr", sales: undefined },
  { month: "May", sales: 450 },
];

//////////////////////////
// AREA
//////////////////////////

const areaExponential = [
  { year: "2018", users: 1000 },
  { year: "2019", users: 4000 },
  { year: "2020", users: 20000 },
  { year: "2021", users: 120000 },
  { year: "2022", users: 700000 },
];

//////////////////////////
// PIE
//////////////////////////

const pieSkewed = [
  { category: "Google", value: 92 },
  { category: "Bing", value: 4 },
  { category: "DuckDuckGo", value: 2 },
  { category: "Others", value: 2 },
];

const pieEqual = [
  { category: "A", value: 10 },
  { category: "B", value: 10 },
  { category: "C", value: 10 },
  { category: "D", value: 10 },
];

const pieMany = Array.from({ length: 15 }, (_, i) => ({
  category: `Category ${i + 1}`,
  value: Math.floor(Math.random() * 200) + 10,
}));

//////////////////////////
// SCATTER
//////////////////////////

const scatterNormal = [
  { x: 10, y: 12 },
  { x: 12, y: 15 },
  { x: 15, y: 17 },
  { x: 18, y: 20 },
];

const scatterOutliers = [
  { x: 10, y: 12 },
  { x: 12, y: 15 },
  { x: 15, y: 17 },
  { x: 18, y: 20 },
  { x: 500, y: 900 },
];

const scatterDense = Array.from({ length: 200 }, () => ({
  x: Math.random() * 100,
  y: Math.random() * 100,
}));

//////////////////////////
// HISTOGRAM
//////////////////////////

const histRaw = Array.from({ length: 200 }, () => ({
  score: Math.floor(Math.random() * 100),
}));

const histSkewed = [
  ...Array.from({ length: 90 }, () => ({ value: 1 })),
  ...Array.from({ length: 5 }, () => ({ value: 10 })),
  ...Array.from({ length: 3 }, () => ({ value: 20 })),
  ...Array.from({ length: 2 }, () => ({ value: 50 })),
];

//////////////////////////
// TABLE
//////////////////////////

const tableNormal = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  name: `Employee ${i + 1}`,
  department: ["Engineering", "Sales", "HR"][i % 3],
  salary: `$${Math.floor(Math.random() * 90000 + 10000)}`,
}));

const tableMissing = [
  { name: "Alice", department: "Engineering" },
  { name: "Bob" },
  { department: "HR" },
];

const tableLongText = [
  {
    id: 1,
    description:
      "This is a very long description field that should test wrapping and overflow handling inside the table component",
    value: 1200,
  },
];

//////////////////////////
// KPI
//////////////////////////

const kpiExtreme = [
  { label: "Total Users", value: "1.2B" },
  { label: "Active Sessions", value: "47.8M" },
  { label: "Conversion Rate", value: "4.23%" },
];

//////////////////////////
// DASHBOARD
//////////////////////////

export default function Dashboard() {
  return (
    <div style={{ padding: 40, maxWidth: 1100, margin: "auto" }}>

      <h1>Visualization Stress Test Dashboard</h1>

      <Section title="KPI">
        <div style={{ display: "flex", gap: 20 }}>
          {kpiExtreme.map((k) => (
            <ChartRenderer
              key={k.label}
              config={{ chartType: "kpi", nameKey: k.label, value: k.value }}
            />
          ))}
        </div>
      </Section>

      <Section title="Bar – Negative Values">
        <ChartRenderer config={{ chartType: "bar", data: barNegative, xKey: "category", yKey: "profit" }} />
      </Section>

      <Section title="Bar – Zero Values">
        <ChartRenderer config={{ chartType: "bar", data: barZero, xKey: "item", yKey: "value" }} />
      </Section>

      <Section title="Bar – Duplicate Categories">
        <ChartRenderer config={{ chartType: "bar", data: barDuplicate, xKey: "region", yKey: "revenue" }} />
      </Section>

      <Section title="Bar – Huge Numbers">
        <ChartRenderer config={{ chartType: "bar", data: barHugeNumbers, xKey: "company", yKey: "revenue" }} />
      </Section>

      <Section title="Bar – Decimals">
        <ChartRenderer config={{ chartType: "bar", data: barDecimals, xKey: "product", yKey: "value" }} />
      </Section>

      <Section title="Bar – Large Dataset">
        <ChartRenderer config={{ chartType: "bar", data: barLarge, xKey: "item", yKey: "value" }} />
      </Section>

      <Section title="Line – Normal">
        <ChartRenderer config={{ chartType: "line", data: lineNormal, xKey: "month", yKey: "sales" }} />
      </Section>

      <Section title="Line – Unsorted Data">
        <ChartRenderer config={{ chartType: "line", data: lineUnsorted, xKey: "month", yKey: "sales" }} />
      </Section>

      <Section title="Line – Single Point">
        <ChartRenderer config={{ chartType: "line", data: lineSingle, xKey: "day", yKey: "value" }} />
      </Section>

      <Section title="Line – Constant Values">
        <ChartRenderer config={{ chartType: "line", data: lineFlat, xKey: "day", yKey: "value" }} />
      </Section>

      <Section title="Line – Missing Values">
        <ChartRenderer config={{ chartType: "line", data: lineMissing, xKey: "month", yKey: "sales" }} />
      </Section>

      <Section title="Line – Date Axis">
        <ChartRenderer config={{ chartType: "line", data: lineDates, xKey: "date", yKey: "value" }} />
      </Section>

      <Section title="Area – Exponential Growth">
        <ChartRenderer config={{ chartType: "area", data: areaExponential, xKey: "year", yKey: "users" }} />
      </Section>

      <Section title="Pie – Skewed">
        <ChartRenderer config={{ chartType: "pie", data: pieSkewed, xKey: "category", yKey: "value" }} />
      </Section>

      <Section title="Pie – Equal Values">
        <ChartRenderer config={{ chartType: "pie", data: pieEqual, xKey: "category", yKey: "value" }} />
      </Section>

      <Section title="Pie – Many Categories">
        <ChartRenderer config={{ chartType: "pie", data: pieMany, xKey: "category", yKey: "value" }} />
      </Section>

      <Section title="Scatter – Normal">
        <ChartRenderer config={{ chartType: "scatter", data: scatterNormal, xKey: "x", yKey: "y" }} />
      </Section>

      <Section title="Scatter – Outliers">
        <ChartRenderer config={{ chartType: "scatter", data: scatterOutliers, xKey: "x", yKey: "y" }} />
      </Section>

      <Section title="Scatter – Dense (200 points)">
        <ChartRenderer config={{ chartType: "scatter", data: scatterDense, xKey: "x", yKey: "y" }} />
      </Section>

      <Section title="Histogram – Raw Values">
        <ChartRenderer config={{ chartType: "histogram", data: histRaw, xKey: "score" }} />
      </Section>

      <Section title="Histogram – Skewed">
        <ChartRenderer config={{ chartType: "histogram", data: histSkewed, xKey: "value" }} />
      </Section>

      <Section title="Table – Normal">
        <ChartRenderer config={{ chartType: "table", data: tableNormal }} />
      </Section>

      <Section title="Table – Missing Fields">
        <ChartRenderer config={{ chartType: "table", data: tableMissing }} />
      </Section>

      <Section title="Table – Long Text">
        <ChartRenderer config={{ chartType: "table", data: tableLongText }} />
      </Section>

    </div>
  );
}