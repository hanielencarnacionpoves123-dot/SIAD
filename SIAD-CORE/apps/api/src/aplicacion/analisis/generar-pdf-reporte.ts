import PDFDocument from 'pdfkit';
import type { ReporteVariableDto } from './construir-reporte-variable';
import type { GraficosPorVariable, ReporteResumenExport } from './informe-export-comun';
import {
  encabezadoColumna,
  filasTablaOrdenadas,
  formatCelda,
  medidasResumen,
  tipoAnalisis,
} from './informe-export-comun';
import { construirParrafosInterpretacion } from './interpretacion-reporte';

const ROW_H = 14;
const IMG_W = 460;
const IMG_H = 260;

function pageBottom(doc: PDFKit.PDFDocument): number {
  return doc.page.height - doc.page.margins.bottom;
}

/** Si y + alto no cabe, nueva página y devuelve y inicial. */
function paginateY(doc: PDFKit.PDFDocument, y: number, needed: number): number {
  if (y + needed <= pageBottom(doc)) return y;
  doc.addPage();
  return doc.page.margins.top;
}

function drawHeaderRow(
  doc: PDFKit.PDFDocument,
  columnas: string[],
  startX: number,
  colW: number,
  y: number,
): number {
  columnas.forEach((col, i) => {
    const x = startX + i * colW;
    doc.save().rect(x, y, colW, ROW_H).fill('#2563eb').restore();
    doc
      .fontSize(7)
      .fillColor('#ffffff')
      .text(encabezadoColumna(col), x + 2, y + 3, {
        width: colW - 4,
        height: ROW_H - 2,
        ellipsis: true,
        lineBreak: false,
      });
  });
  return y + ROW_H;
}

function drawTabla(doc: PDFKit.PDFDocument, filas: Record<string, unknown>[]) {
  if (filas.length === 0) return;
  const columnas = Object.keys(filas[0] ?? {});
  const tableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colW = tableWidth / columnas.length;
  const startX = doc.page.margins.left;

  let y = paginateY(doc, doc.y, ROW_H + 4);
  y = drawHeaderRow(doc, columnas, startX, colW, y);

  for (let ri = 0; ri < filas.length; ri++) {
    y = paginateY(doc, y, ROW_H);
    if (y === doc.page.margins.top) {
      y = drawHeaderRow(doc, columnas, startX, colW, y);
    }
    if (ri % 2 === 1) {
      doc.save().rect(startX, y, tableWidth, ROW_H).fill('#f1f5f9').restore();
    }
    columnas.forEach((col, i) => {
      const x = startX + i * colW;
      doc
        .fontSize(7)
        .fillColor('#0f172a')
        .text(formatCelda(col, filas[ri][col]), x + 2, y + 3, {
          width: colW - 4,
          height: ROW_H - 2,
          ellipsis: true,
          lineBreak: false,
        });
    });
    y += ROW_H;
  }
  doc.y = y + 8;
}

function seccionVariable(
  doc: PDFKit.PDFDocument,
  v: ReporteVariableDto,
  graficos: GraficosPorVariable,
) {
  let y = paginateY(doc, doc.y, 60);
  doc.y = y;

  doc
    .fontSize(13)
    .fillColor('#1d4ed8')
    .text(`${v.variable.etiqueta} (${v.variable.codigo})`);
  doc
    .fontSize(9)
    .fillColor('#475569')
    .text(`${tipoAnalisis(v)} · n = ${v.variable.nValidos}`);
  doc.moveDown(0.35);

  for (const m of medidasResumen(v)) {
    doc.fontSize(9).fillColor('#0f172a').text(`${m.label}: `, { continued: true });
    doc.fillColor('#334155').text(m.valor);
  }

  if (v.metodologiaRangos?.metodo === 'Sturges') {
    doc
      .fontSize(9)
      .fillColor('#5b21b6')
      .text(
        `Sturges: m = ${v.metodologiaRangos.m}, R = ${v.metodologiaRangos.R}, C = ${v.metodologiaRangos.C}`,
      );
  }

  doc.moveDown(0.4);
  doc.fontSize(10).fillColor('#0f172a').text('Tabla de frecuencias');
  doc.moveDown(0.25);
  drawTabla(doc, filasTablaOrdenadas(v));

  const imgs = graficos.get(v.variable.codigo) ?? [];
  if (imgs.length > 0) {
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#0f172a').text('Gráficos');
    doc.moveDown(0.35);

    for (const img of imgs) {
      y = paginateY(doc, doc.y, IMG_H + 24);
      doc.y = y;
      doc.fontSize(9).fillColor('#64748b').text(img.titulo);
      doc.moveDown(0.15);
      y = doc.y;
      y = paginateY(doc, y, IMG_H);
      doc.y = y;
      const x =
        doc.page.margins.left +
        (doc.page.width - doc.page.margins.left - doc.page.margins.right - IMG_W) / 2;
      doc.image(img.buffer, x, y, { fit: [IMG_W, IMG_H] });
      doc.y = y + IMG_H + 12;
    }
  }

  const filasInterp = filasTablaOrdenadas(v);
  const interpretacion = construirParrafosInterpretacion({
    codigo: v.variable.codigo,
    etiqueta: v.variable.etiqueta,
    tipoTabla: v.tabla.tipo,
    nValidos: v.variable.nValidos,
    filas: filasInterp as Record<string, string | number>[],
    resumen: v.resumen as Record<string, unknown> | undefined,
  });
  if (interpretacion.length > 0) {
    doc.moveDown(0.35);
    let yInt = paginateY(doc, doc.y, 40);
    doc.y = yInt;
    doc.fontSize(10).fillColor('#0f172a').text('Interpretación');
    doc.fontSize(8).fillColor('#64748b').text('Lectura descriptiva sobre la muestra (no sobre la población N).');
    doc.moveDown(0.25);
    for (const parrafo of interpretacion) {
      yInt = paginateY(doc, doc.y, 36);
      doc.y = yInt;
      doc.fontSize(9).fillColor('#334155').text(parrafo, {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        align: 'justify',
      });
      doc.moveDown(0.35);
    }
  }

  doc.moveDown(0.5);
}

export function generarPdfReporte(
  reporte: ReporteResumenExport,
  graficos: GraficosPorVariable,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const p = reporte.parametrosMuestreo;
    const fecha = new Date().toLocaleString('es-PE');

    doc.fontSize(20).fillColor('#0f172a').text('SIAD', { align: 'center' });
    doc.fontSize(12).fillColor('#64748b').text('Informe de análisis descriptivo', { align: 'center' });
    doc.fontSize(9).text(`Generado: ${fecha}`, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(12).fillColor('#2563eb').text('Datos analizados');
    doc.moveDown(0.35);
    doc.fontSize(9).fillColor('#0f172a');
    doc.text(`Población N = ${p.N ?? '—'}   ·   Muestra n = ${p.n ?? '—'}`);
    doc
      .fontSize(8)
      .fillColor('#64748b')
      .text('Cuadros y gráficos: solo la muestra (n casos).');
    doc.moveDown(0.8);

    doc.fontSize(12).fillColor('#2563eb').text('Análisis por variable');
    doc.moveDown(0.5);

    for (const v of reporte.variables) {
      seccionVariable(doc, v, graficos);
    }

    doc.end();
  });
}
