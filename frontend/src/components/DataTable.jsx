export default function DataTable({ data }) {

  if (!data || data.length === 0)
    return <div style={{ color: "#888" }}>No data</div>;

  // Collect ALL column keys from every row (handles rows with missing fields)
  const columns = Array.from(
    data.reduce((set, row) => {
      Object.keys(row).forEach(k => set.add(k));
      return set;
    }, new Set())
  );

  return (
    <div
      style={{
        overflowX: "auto",
        overflowY: "auto",
        maxHeight: "500px",
        width: "100%",
      }}
    >
      <table
        style={{
          borderCollapse: "collapse",
          width: "100%",
          tableLayout: "fixed",   /* fixed layout enables word-wrap per column */
        }}
      >
        <colgroup>
          {columns.map(col => (
            /* Each column gets a minimum width; browser distributes the rest evenly */
            <col key={col} style={{ minWidth: 100 }} />
          ))}
        </colgroup>

        <thead>
          <tr>
            {columns.map(col => (
              <th
                key={col}
                style={{
                  padding: "10px 12px",
                  background: "#1f1f1f",
                  textAlign: "left",
                  fontWeight: 600,
                  fontSize: 13,
                  position: "sticky",
                  top: 0,
                  zIndex: 1,
                  whiteSpace: "nowrap",        /* headers stay on one line */
                  borderBottom: "2px solid #27272a",
                  color: "#e4e4e7"
                }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data.map((row, i) => (
            <tr
              key={i}
              style={{ background: i % 2 === 0 ? "transparent" : "#18181b" }}
            >
              {columns.map(col => {
                const val = row[col];
                const isEmpty = val == null || val === "";
                const cellText = isEmpty ? "—" : String(val);

                return (
                  <td
                    key={col}
                    title={isEmpty ? undefined : cellText}   /* tooltip on hover */
                    style={{
                      padding: "8px 12px",
                      fontSize: 13,
                      color: isEmpty ? "#71717a" : "#d4d4d8",
                      verticalAlign: "top",
                      borderBottom: "1px solid #27272a",
                      /* ── Long-text wrapping ── */
                      wordBreak: "break-word",   /* break very long uninterrupted strings */
                      overflowWrap: "break-word",
                      whiteSpace: "pre-wrap",    /* preserve intentional newlines, wrap rest */
                      maxWidth: 320,             /* cap column width so text multilines */
                    }}
                  >
                    {cellText}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}