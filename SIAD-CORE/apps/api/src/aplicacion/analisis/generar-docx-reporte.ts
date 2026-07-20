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
import {
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

function limpiarTexto(s: string): string {
  return s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

function celda(texto: string, bold = false, header = false): TableCell {
  const t = limpiarTexto(texto);
  return new TableCell({
    shading: header
      ? { fill: '2563EB', type: ShadingType.CLEAR, color: 'auto' }
      : undefined,
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text: t,
            bold: bold || header,
            color: header ? 'FFFFFF' : undefined,
            size: header ? 18 : 20,
          }),
        ],
      }),
    ],
  });
}

function tablaFrecuencias(filas: Record<string, unknown>[]): Table {
  const columnas = Object.keys(filas[0] ?? {});
  const header = new TableRow({
    children: columnas.map((k) => celda(encabezadoColumna(k), true, true)),
  });
  const body = filas.map((row, i) =>
    new TableRow({
      children: columnas.map((k) => {
        const alt = i % 2 === 1;
        return new TableCell({
          shading: alt ? { fill: 'F1F5F9', type: ShadingType.CLEAR, color: 'auto' } : undefined,
          children: [
            new Paragraph({
              children: [new TextRun({ text: formatCelda(k, row[k]), size: 20 })],
            }),
          ],
        });
      }),
    }),
  );
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [header, ...body],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
    },
  });
}

function pngValido(buffer: Buffer): boolean {
  return (
    buffer.length > 200 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  );
}

function parrafoImagen(titulo: string, buffer: Buffer): Paragraph[] {
  const tit = limpiarTexto(titulo);
  if (!pngValido(buffer) || buffer.length > 1_500_000) {
    return [
      new Paragraph({
        children: [
          new TextRun({ text: `${tit} (no disponible en este informe)`, italics: true }),
        ],
        spacing: { before: 120, after: 120 },
      }),
    ];
  }
  return [
    new Paragraph({
      children: [new TextRun({ text: tit, bold: true, size: 22 })],
      spacing: { before: 160, after: 80 },
    }),
    new Paragraph({
      children: [
        new ImageRun({
          type: 'png',
          data: buffer,
          transformation: { width: 450, height: 260 },
        }),
      ],
      spacing: { after: 200 },
    }),
  ];
}

function seccionVariable(v: ReporteVariableDto, graficos: GraficosPorVariable): (Paragraph | Table)[] {
  const filas = filasTablaOrdenadas(v);
  const bloques: (Paragraph | Table)[] = [
    new Paragraph({
      text: `${v.variable.etiqueta} (${v.variable.codigo})`,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Tipo: ', bold: true }),
        new TextRun({ text: tipoAnalisis(v) }),
        new TextRun({ text: '   ·   n válidos: ', bold: true }),
        new TextRun({ text: String(v.variable.nValidos) }),
      ],
    }),
  ];

  for (const m of medidasResumen(v)) {
    bloques.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${m.label}: `, bold: true }),
          new TextRun({ text: m.valor }),
        ],
      }),
    );
  }

  if (v.metodologiaRangos && v.metodologiaRangos.metodo === 'Sturges') {
    bloques.push(
      new Paragraph({
        children: [
          new TextRun({ text: 'Intervalos (Sturges): ', bold: true, color: '5B21B6' }),
          new TextRun({
            text: `m = ${v.metodologiaRangos.m}, R = ${v.metodologiaRangos.R}, C = ${v.metodologiaRangos.C}`,
          }),
        ],
        spacing: { before: 80, after: 80 },
      }),
    );
  }

  bloques.push(
    new Paragraph({
      children: [new TextRun({ text: 'Tabla de frecuencias', bold: true, size: 22 })],
      spacing: { before: 120, after: 80 },
    }),
  );

  if (filas.length > 0) {
    bloques.push(tablaFrecuencias(filas));
  } else {
    bloques.push(new Paragraph({ text: 'Sin datos válidos para esta variable.' }));
  }

  const imgs = graficos.get(v.variable.codigo) ?? [];
  if (imgs.length > 0) {
    bloques.push(
      new Paragraph({
        children: [new TextRun({ text: 'Gráficos', bold: true, size: 22 })],
        spacing: { before: 200, after: 80 },
      }),
    );
    for (const img of imgs) {
      bloques.push(...parrafoImagen(img.titulo, img.buffer));
    }
  }

  const interpretacion = construirParrafosInterpretacion({
    codigo: v.variable.codigo,
    etiqueta: v.variable.etiqueta,
    tipoTabla: v.tabla.tipo,
    nValidos: v.variable.nValidos,
    filas: filas as Record<string, string | number>[],
    resumen: v.resumen as Record<string, unknown> | undefined,
  });
  if (interpretacion.length > 0) {
    bloques.push(
      new Paragraph({
        children: [new TextRun({ text: 'Interpretación', bold: true, size: 22 })],
        spacing: { before: 200, after: 80 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: 'Lectura descriptiva sobre la muestra (no sobre la población N).',
            italics: true,
            color: '64748B',
            size: 18,
          }),
        ],
        spacing: { after: 80 },
      }),
    );
    for (const texto of interpretacion) {
      bloques.push(
        new Paragraph({
          children: [new TextRun({ text: limpiarTexto(texto), size: 20 })],
          spacing: { after: 100 },
        }),
      );
    }
  }

  return bloques;
}

export async function generarDocxReporte(
  reporte: ReporteResumenExport,
  graficos: GraficosPorVariable,
  opciones?: { incluirGraficos?: boolean },
): Promise<Buffer> {
  const graficosUsar = opciones?.incluirGraficos === false ? new Map() : graficos;
  const p = reporte.parametrosMuestreo;
  const fecha = limpiarTexto(new Date().toLocaleString('es-PE'));

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: 'SIAD — Informe de análisis descriptivo',
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [new TextRun({ text: `Generado: ${fecha}`, italics: true, color: '64748B' })],
      spacing: { after: 240 },
    }),
    new Paragraph({
      text: 'Datos analizados',
      heading: HeadingLevel.HEADING_1,
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Población (N): ', bold: true }),
        new TextRun({ text: String(p.N ?? '—') }),
        new TextRun({ text: '   ·   Muestra (n): ', bold: true }),
        new TextRun({ text: String(p.n ?? '—') }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Todos los cuadros y gráficos siguientes corresponden únicamente a la muestra de n casos.',
          italics: true,
          color: '64748B',
        }),
      ],
      spacing: { after: 320 },
    }),
    new Paragraph({
      text: 'Análisis por variable',
      heading: HeadingLevel.HEADING_1,
    }),
  ];

  for (const v of reporte.variables) {
    children.push(...seccionVariable(v, graficosUsar));
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const buf = await Packer.toBuffer(doc);
  if (buf.length < 100 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
    throw new Error('DOCX inválido');
  }
  return buf;
}

export type { ReporteResumenExport };
