export default function KpiCard({ title, value }) {
    return (
        <div style={{
        padding: "20px",
        borderRadius: "10px",
        background: "#18181b",
        border: "1px solid #27272a",
        textAlign: "center"
        }}>
        <h4 style={{ color: "#a1a1aa", margin: "0 0 8px 0" }}>{title}</h4>
        <h2 style={{ color: "#e4e4e7", margin: 0 }}>{value}</h2>
        </div>
    );
}