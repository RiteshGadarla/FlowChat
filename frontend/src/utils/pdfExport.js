import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';

// ─── Constants ────────────────────────────────────────────────────────────────
const PAGE_W = 210;      // A4 width  (mm)
const PAGE_H = 297;      // A4 height (mm)
const MARGIN = 16;       // left / right margin (mm)
const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM_SAFE = PAGE_H - MARGIN;  // don't write below this

// Brand colours
const CLR_PRIMARY = [99, 102, 241];   // indigo-500
const CLR_LABEL = [120, 120, 140];
const CLR_DARK = [30, 30, 40];
const CLR_LIGHT = [240, 240, 245];
const CLR_MID = [90, 90, 110];
const CLR_SEPARATOR = [55, 55, 75];

// ─── Utility helpers ──────────────────────────────────────────────────────────

/** Advance y; add a new page if we'd overflow. Returns the new y. */
function ensureSpace(doc, y, needed) {
  if (y + needed > BOTTOM_SAFE) {
    doc.addPage();
    return MARGIN + 6;
  }
  return y;
}

/** Draw a thin separator line and advance y by 4 mm. */
function drawSeparator(doc, y) {
  doc.setDrawColor(...CLR_SEPARATOR);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  return y + 4;
}

/** Render a section header (coloured badge-style). Returns new y. */
function sectionHeader(doc, y, number, text) {
  y = ensureSpace(doc, y, 12);

  // Filled rounded rect behind the number badge
  doc.setFillColor(...CLR_PRIMARY);
  doc.roundedRect(MARGIN, y - 4, 7, 6, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(String(number), MARGIN + 3.5, y, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...CLR_PRIMARY);
  doc.text(text, MARGIN + 10, y);

  return y + 7;
}

/** Wrap and render body text. Returns new y. */
function bodyText(doc, y, text, opts = {}) {
  const fontSize = opts.fontSize ?? 9;
  const color = opts.color ?? CLR_DARK;
  const italic = opts.italic ?? false;

  doc.setFont('helvetica', italic ? 'italic' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...color);

  const lines = doc.splitTextToSize(String(text || ''), CONTENT_W);
  lines.forEach((line) => {
    y = ensureSpace(doc, y, 6);
    doc.text(line, MARGIN, y);
    y += 5.5;
  });
  return y;
}

// ─── Chart capture ────────────────────────────────────────────────────────────

/**
 * Capture a chart DOM node by its data-chart-id attribute.
 * Returns a { dataUrl, aspectRatio } object, or null on failure.
 */
async function captureChart(chartId) {
  const el = document.querySelector(`[data-chart-id="${chartId}"]`);
  if (!el) return null;

  // Brief pause so Recharts finishes any pending animations
  await new Promise((r) => setTimeout(r, 120));

  try {
    // Temporarily expand the element to its full scroll height so the
    // entire chart is captured even when the container clips overflow.
    const origHeight = el.style.height;
    const origOverflow = el.style.overflow;
    el.style.height = el.scrollHeight + 'px';
    el.style.overflow = 'visible';

    const canvas = await html2canvas(el, {
      scale: 4,                        // higher scale = sharper image
      backgroundColor: '#0f0f0f',
      useCORS: true,
      logging: false,
      allowTaint: true,
      width: el.scrollWidth,
      height: el.scrollHeight,
    });

    // Restore original styles
    el.style.height = origHeight;
    el.style.overflow = origOverflow;

    const ratio = canvas.height / canvas.width;
    return { dataUrl: canvas.toDataURL('image/png', 1.0), aspectRatio: ratio };
  } catch {
    return null;
  }
}

// ─── Report builder ───────────────────────────────────────────────────────────

/**
 * Build a structured report object from chat messages.
 *
 * report = {
 *   title,  date,  chatTitle,
 *   userQueries : [string],
 *   summaries   : [string],          // assistant text blocks
 *   visualizations : [{ title, type, chartId, data }],
 *   tableData   : { columns, rows }  // from the first chart with data
 * }
 */
function buildReport(chatTitle, messages) {
  const report = {
    title: 'FlowChat BI Report',
    date: new Date().toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
    }),
    chatTitle,
    userQueries: [],
    summaries: [],
    visualizations: [],
    tableData: null,
  };

  messages.forEach((msg, msgIdx) => {
    if (msg.role === 'user') {
      if (msg.content?.trim()) report.userQueries.push(msg.content.trim());
      return;
    }

    // Assistant message
    if (msg.content?.trim()) report.summaries.push(msg.content.trim());

    if (!msg.charts || msg.charts.length === 0) return;

    // Pick the data table from the first chart that has usable data
    // and isn't purely a KPI or table type
    const dataSource = msg.charts.find(
      (c) => c.data && c.data.length > 0 && c.chartType !== 'kpi'
    );

    if (dataSource && !report.tableData) {
      const columns = Array.from(
        dataSource.data.reduce((set, row) => {
          Object.keys(row).forEach((k) => set.add(k));
          return set;
        }, new Set())
      );
      const rows = dataSource.data.slice(0, 50).map((row) =>
        columns.map((col) => {
          const v = row[col];
          return v == null || v === '' ? '—' : String(v);
        })
      );
      report.tableData = { columns, rows, total: dataSource.data.length };
    }

    // Capture metadata for each non-table, non-kpi visualization
    msg.charts.forEach((chart, chartIdx) => {
      if (chart.chartType === 'table' || chart.chartType === 'kpi') return;
      report.visualizations.push({
        title: chart.title || `Visualization ${report.visualizations.length + 1}`,
        type: chart.chartType,
        chartId: `chart-${msgIdx}-${chartIdx}`,
      });
    });
  });

  return report;
}

// ─── PDF Renderer ─────────────────────────────────────────────────────────────

async function renderPDF(report, capturedCharts) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  let y = MARGIN;

  // ── Cover / title block ───────────────────────────────────────────────────
  // Gradient-like dark banner at the top
  doc.setFillColor(15, 15, 25);
  doc.rect(0, 0, PAGE_W, 38, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...CLR_PRIMARY);
  doc.text('FlowChat', MARGIN, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...CLR_LABEL);
  doc.text('Business Intelligence Report', MARGIN, 25);

  doc.setFontSize(8);
  doc.setTextColor(...CLR_MID);
  doc.text(
    `${report.chatTitle || 'Analysis'}  ·  ${report.date}`,
    MARGIN, 32
  );

  y = 46;

  // ── Section 1: User Query ─────────────────────────────────────────────────
  y = sectionHeader(doc, y, 1, 'User Query');
  if (report.userQueries.length === 0) {
    y = bodyText(doc, y, 'No user query recorded.', { italic: true, color: CLR_LABEL });
  } else {
    report.userQueries.forEach((q) => {
      // Highlighted query box
      const lines = doc.splitTextToSize(q, CONTENT_W - 8);
      const boxH = lines.length * 5.5 + 6;
      y = ensureSpace(doc, y, boxH + 4);
      doc.setFillColor(25, 25, 45);
      doc.roundedRect(MARGIN, y - 3, CONTENT_W, boxH, 2, 2, 'F');
      doc.setDrawColor(...CLR_PRIMARY);
      doc.setLineWidth(0.5);
      doc.line(MARGIN + 0.3, y - 3, MARGIN + 0.3, y - 3 + boxH);
      y = bodyText(doc, y + 1, q, { fontSize: 9.5, color: CLR_LIGHT });
      y += 3;
    });
  }
  y += 3;
  y = drawSeparator(doc, y);

  // ── Section 2: AI Analysis Summary ───────────────────────────────────────
  y = sectionHeader(doc, y, 2, 'AI Analysis Summary');
  if (report.summaries.length === 0) {
    y = bodyText(doc, y, 'No analysis summary available.', { italic: true, color: CLR_LABEL });
  } else {
    report.summaries.forEach((s, idx) => {
      if (idx > 0) y += 2;
      y = bodyText(doc, y, s, { fontSize: 9, color: [50, 50, 60] });
    });
  }
  y += 3;
  y = drawSeparator(doc, y);

  // ── Section 3: Visualizations ─────────────────────────────────────────────
  y = sectionHeader(doc, y, 3, 'Visualizations');

  if (report.visualizations.length === 0) {
    y = bodyText(doc, y, 'No visualizations were found in this conversation.', {
      italic: true, color: CLR_LABEL,
    });
  } else {
    for (let vi = 0; vi < report.visualizations.length; vi++) {
      const viz = report.visualizations[vi];
      const captured = capturedCharts[viz.chartId];

      // Chart sub-header
      y = ensureSpace(doc, y, 14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...CLR_PRIMARY);
      const typeLabel = viz.type ? ` (${viz.type})` : '';
      doc.text(`${vi + 1}.  ${viz.title}${typeLabel}`, MARGIN, y);
      y += 7;

      if (captured) {
        // Maximum height available on a content page (leave margin at top and bottom)
        const MAX_IMG_H = PAGE_H - MARGIN * 2 - 20; // ~245 mm

        // Natural height from aspect ratio; allow it to grow to MAX_IMG_H
        const imgW = CONTENT_W;
        const naturalH = imgW * captured.aspectRatio;
        const imgH = Math.min(naturalH, MAX_IMG_H);

        // If the chart won't fit on the remaining page, start a new page
        if (y + imgH + 6 > BOTTOM_SAFE) {
          doc.addPage();
          y = MARGIN + 6;
        }

        // Thin border rect around chart
        doc.setDrawColor(...CLR_SEPARATOR);
        doc.setLineWidth(0.3);
        doc.roundedRect(MARGIN - 1, y - 1, CONTENT_W + 2, imgH + 2, 1, 1);

        doc.addImage(captured.dataUrl, 'PNG', MARGIN, y, imgW, imgH, undefined, 'FAST');
        y += imgH + 8;
      } else {
        y = ensureSpace(doc, y, 10);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(...CLR_LABEL);
        doc.text(
          '⚠  Chart image could not be captured — the chart may still be loading.',
          MARGIN,
          y
        );
        y += 8;
      }

      if (vi < report.visualizations.length - 1) y += 2;
    }
  }

  y += 3;
  y = drawSeparator(doc, y);

  // ── Section 4: Data Table ─────────────────────────────────────────────────
  y = sectionHeader(doc, y, 4, 'Data Table');

  if (!report.tableData || report.tableData.rows.length === 0) {
    y = bodyText(doc, y, 'No tabular data available.', { italic: true, color: CLR_LABEL });
  } else {
    y = ensureSpace(doc, y, 20);

    autoTable(doc, {
      startY: y,
      head: [report.tableData.columns],
      body: report.tableData.rows,
      styles: {
        fontSize: 7.5,
        cellPadding: 2.5,
        textColor: [50, 50, 65],
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: CLR_PRIMARY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: { fillColor: [248, 248, 252] },
      margin: { left: MARGIN, right: MARGIN },
      tableWidth: CONTENT_W,
    });

    y = doc.lastAutoTable.finalY + 5;

    if (report.tableData.total > 50) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(...CLR_LABEL);
      doc.text(
        `Showing 50 of ${report.tableData.total} rows.`,
        MARGIN,
        y
      );
      y += 5;
    }
  }

  // ── Footer on every page ──────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...CLR_LABEL);
    doc.text(
      `FlowChat BI Report  ·  ${report.date}`,
      MARGIN,
      PAGE_H - 7
    );
    doc.text(
      `Page ${p} of ${pageCount}`,
      PAGE_W - MARGIN,
      PAGE_H - 7,
      { align: 'right' }
    );
  }

  return doc;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Build a BI-style PDF from chat messages and trigger download.
 *
 * @param {string} chatTitle
 * @param {Array}  messages  — Array of { role, content, timestamp, charts }
 */
export async function exportChatToPDF(chatTitle = 'FlowChat', messages = []) {
  // 1. Build structured report object
  const report = buildReport(chatTitle, messages);

  // 2. Capture all chart images concurrently
  const capturedCharts = {};
  await Promise.all(
    report.visualizations.map(async (viz) => {
      const result = await captureChart(viz.chartId);
      capturedCharts[viz.chartId] = result;   // null means capture failed
    })
  );

  // 3. Render PDF
  const doc = await renderPDF(report, capturedCharts);

  // 4. Download
  const filename = `flowchat-report-${Date.now()}.pdf`;
  doc.save(filename);
}
