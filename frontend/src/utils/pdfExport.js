import jsPDF from 'jspdf';

/**
 * Exports the given chat messages as a PDF file.
 * @param {string} title - Chat title
 * @param {Array} messages - Array of { role, content, timestamp }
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

  doc.setFontSize(10);

  messages.forEach((msg) => {
    const label = msg.role === 'user' ? 'You' : 'Assistant';
    const timestamp = msg.timestamp || '';

    // Role label
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(msg.role === 'user' ? 30 : 80, 30, 30);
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

    y += 4; // spacing between messages
  });

  doc.save(`flowchat-${Date.now()}.pdf`);
}
