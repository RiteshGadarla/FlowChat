import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Exports the given chat messages as a PDF file.
 * @param {string} title - Chat title
 * @param {Array} messages - Array of { role, content, timestamp, charts }
 */
export function exportChatToPDF(title = 'FlowChat Conversation', messages = []) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 20;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 0, 0);
  doc.text('FlowChat', margin, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  doc.text(title, margin, y);
  y += 5;

  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  messages.forEach((msg) => {
    const label = msg.role === 'user' ? 'You' : 'Assistant';
    const timestamp = msg.timestamp || '';

    // Role label
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(msg.role === 'user' ? 30 : 80, 30, 30);
    if (y > 275) { doc.addPage(); y = 20; }
    doc.text(`${label}  ${timestamp}`, margin, y);
    y += 5;

    // Message content — wrap long lines
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 30, 30);
    const lines = doc.splitTextToSize(msg.content, maxWidth);
    lines.forEach((line) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, margin, y);
      y += 5;
    });

    // Add Charts metadata & table data
    if (msg.charts && msg.charts.length > 0) {
      msg.charts.forEach((chart) => {
        if (y > 265) {
          doc.addPage();
          y = 20;
        } else {
          y += 5;
        }
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(60, 60, 220); // Subtle blue for visualization headers
        const chartTitle = chart.title || 'Extracted Data';
        doc.text(`Visualization: ${chartTitle} (${chart.chartType})`, margin, y);
        y += 5;

        // Render preview table of data
        if (chart.data && chart.data.length > 0) {
          const columns = Array.from(
            chart.data.reduce((set, row) => {
              Object.keys(row).forEach((k) => set.add(k));
              return set;
            }, new Set())
          );

          // Render only up to 15 rows for preview
          const rowData = chart.data.slice(0, 15).map((row) => 
            columns.map((col) => {
              const val = row[col];
              return val == null || val === "" ? "—" : String(val);
            })
          );

          autoTable(doc, {
            startY: y,
            head: [columns],
            body: rowData,
            styles: { fontSize: 8, cellPadding: 2, textColor: [50, 50, 50] },
            headStyles: { fillColor: [230, 230, 230], textColor: [0, 0, 0] },
            margin: { left: margin, right: margin },
          });

          // update Y to position after table
          y = doc.lastAutoTable.finalY + 8;
          
          if (chart.data.length > 15) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(8);
            doc.setTextColor(120, 120, 120);
            doc.text(`... and ${chart.data.length - 15} more rows not shown.`, margin, y - 4);
          }
        } else {
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(120, 120, 120);
          doc.text('No data representation available.', margin, y);
          y += 5;
        }
      });
    }

    y += 4; // spacing between messages
  });

  doc.save(`flowchat-${Date.now()}.pdf`);
}
