import {
  ETIQUETAS_CATEGORIA,
  MODULOS_ANALISIS_INFORME,
  ORDEN_CATEGORIAS,
} from '@siad/domain';
import type { ReporteVariableDto } from './construir-reporte-variable';
import { FRAGMENTOS_CODIGO_INFORME } from './fragmentos-codigo-informe';
import {
  encabezadoColumna,
  filasTablaOrdenadas,
  formatCelda,
  medidasResumen,
  tipoAnalisis,
  type ReporteResumenExport,
} from './informe-export-comun';
import { construirParrafosInterpretacion } from './interpretacion-reporte';
import { escaparLatex, escaparListing } from './latex-utils';

function latexPreamble(): string {
  return String.raw`\documentclass[11pt,a4paper]{report}
\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage[spanish,es-tabla]{babel}
\usepackage{geometry}
\usepackage{graphicx}
\usepackage{booktabs}
\usepackage{longtable}
\usepackage{array}
\usepackage{hyperref}
\usepackage{xcolor}
\usepackage{listings}
\usepackage{float}
\usepackage{caption}
\geometry{margin=2.4cm}
\hypersetup{colorlinks=true,linkcolor=blue!60!black,urlcolor=blue!60!black}
\lstdefinestyle{siad}{
  basicstyle=\ttfamily\small,
  breaklines=true,
  frame=single,
  rulecolor=\color{gray!40},
  backgroundcolor=\color{gray!5},
  numbers=left,
  numberstyle=\tiny\color{gray},
  tabsize=2,
  showstringspaces=false,
  literate={á}{{\'a}}1 {é}{{\'e}}1 {í}{{\'i}}1 {ó}{{\'o}}1 {ú}{{\'u}}1
           {Á}{{\'A}}1 {É}{{\'E}}1 {Í}{{\'I}}1 {Ó}{{\'O}}1 {Ú}{{\'U}}1
           {ñ}{{\~n}}1 {Ñ}{{\~N}}1
}
\lstset{style=siad}
\title{SIAD --- Informe técnico y resultados\\{\large Sistema Inteligente de Análisis de Datos}}
\author{Generado automáticamente por SIAD}
\date{\today}
\begin{document}
\maketitle
\begin{abstract}
Documento \LaTeX{} con (i) arquitectura del sistema SIAD, (ii) parámetros de muestreo y muestra activa,
(iii) resultados descriptivos por variable (tablas e interpretación) y (iv) anexo con fragmentos de código
del motor estadístico y exportación. Los gráficos pueden insertarse desde la exportación PDF/Word de SIAD o
como capturas de pantalla en la carpeta \texttt{figuras/}.
\end{abstract}
\tableofcontents
\clearpage
`;
}

function latexEnd(): string {
  return String.raw`\end{document}
`;
}

function seccionArquitectura(): string {
  const lines: string[] = [
    '\\chapter{Arquitectura del sistema SIAD}',
    'SIAD organiza el análisis en capas: dominio estadístico (\\texttt{@siad/domain}), API NestJS y frontend React.',
    'La tabla \\ref{tab:modulos} resume módulos y rutas del repositorio.',
    '',
    '\\begin{table}[H]',
    '\\centering',
    '\\caption{Módulos principales de SIAD}',
    '\\label{tab:modulos}',
    '\\small',
    '\\begin{tabular}{@{}p{2.2cm}p{3.2cm}p{5.2cm}p{4cm}@{}}',
    '\\toprule',
    '\\textbf{Categoría} & \\textbf{Módulo} & \\textbf{Responsabilidad} & \\textbf{Ruta} \\\\',
    '\\midrule',
  ];

  for (const cat of ORDEN_CATEGORIAS) {
    const items = MODULOS_ANALISIS_INFORME.filter((m) => m.categoria === cat).sort(
      (a, b) => a.orden - b.orden,
    );
    for (const m of items) {
      const catLabel = escaparLatex(ETIQUETAS_CATEGORIA[cat] ?? cat);
      lines.push(
        `${catLabel} & ${escaparLatex(m.titulo)} & ${escaparLatex(m.responsabilidad)} & \\texttt{${escaparLatex(m.ruta)}} \\\\`,
      );
    }
  }

  lines.push('\\bottomrule', '\\end{tabular}', '\\end{table}', '');
  return lines.join('\n');
}

function seccionMuestreo(p: ReporteResumenExport['parametrosMuestreo']): string {
  return [
    '\\chapter{Muestreo}',
    'Población y muestra utilizadas en los reportes siguientes (corrida activa en SIAD).',
    '',
    '\\begin{tabular}{@{}ll@{}}',
    '\\toprule',
    `Población ($N$) & ${escaparLatex(String(p.N ?? '—'))} \\\\`,
    `Muestra ($n$) & ${escaparLatex(String(p.n ?? '—'))} \\\\`,
    `Nivel de confianza & ${escaparLatex(String(p.nivelConfianza ?? '—'))} \\\\`,
    `Error máximo ($e$) & ${escaparLatex(String(p.errorMaximo ?? '—'))} \\\\`,
    `$p$ / $q$ & ${escaparLatex(String(p.p ?? '—'))} / ${escaparLatex(String(p.q ?? '—'))} \\\\`,
    `$Z$ & ${escaparLatex(String(p.Z ?? '—'))} \\\\`,
    `$n_0$ & ${escaparLatex(String(p.n0 ?? '—'))} \\\\`,
    `$n_f$ & ${escaparLatex(String(p.nf ?? '—'))} \\\\`,
    `Semilla M.A.S. & ${escaparLatex(String(p.semilla ?? '—'))} \\\\`,
    `Método & ${escaparLatex(String(p.metodo ?? 'MAS'))} \\\\`,
    '\\bottomrule',
    '\\end{tabular}',
    '',
    '\\section{Fórmulas implementadas}',
    'El tamaño muestral finito y la selección M.A.S. se implementan en el paquete \\texttt{@siad/domain} (véase anexo).',
    '',
  ].join('\n');
}

function latexTablaFrecuencias(v: ReporteVariableDto): string {
  const filas = filasTablaOrdenadas(v);
  if (filas.length === 0) return '';
  const cols = Object.keys(filas[0] ?? {});
  const colSpec = cols.map(() => 'r').join('');
  const header = cols.map((k) => escaparLatex(encabezadoColumna(k))).join(' & ');
  const body = filas
    .map((row) => cols.map((k) => escaparLatex(formatCelda(k, row[k]))).join(' & '))
    .join(' \\\\\n');

  return [
    '\\begin{longtable}{@{}' + colSpec + '@{}}',
    '\\caption{Tabla de frecuencias — ' + escaparLatex(v.variable.etiqueta) + '} \\\\',
    '\\toprule',
    header + ' \\\\',
    '\\midrule',
    '\\endfirsthead',
    '\\toprule',
    header + ' \\\\',
    '\\midrule',
    '\\endhead',
    body + ' \\\\',
    '\\bottomrule',
    '\\end{longtable}',
    '',
  ].join('\n');
}

function seccionVariable(v: ReporteVariableDto): string {
  const codigo = escaparLatex(v.variable.codigo);
  const etiqueta = escaparLatex(v.variable.etiqueta);
  const esNominal = v.tabla.tipo === 'nominal';
  const medidas = medidasResumen(v);
  const filasInterp = filasTablaOrdenadas(v) as Record<string, string | number>[];

  const parts: string[] = [
    '\\section{' + etiqueta + ' \\texttt{' + codigo + '}}',
    `\\textbf{Tipo:} ${escaparLatex(tipoAnalisis(v))}. \\textbf{Casos válidos:} $n = ${v.variable.nValidos}$.`,
    '',
  ];

  if (medidas.length > 0) {
    parts.push('\\subsection{Medidas de resumen}', '\\begin{itemize}');
    for (const m of medidas) {
      parts.push(`\\item ${escaparLatex(m.label)}: ${escaparLatex(m.valor)}`);
    }
    parts.push('\\end{itemize}', '');
  }

  if (v.metodologiaRangos && v.tabla.tipo === 'agrupada_sturges') {
    const mr = v.metodologiaRangos as { m?: number; R?: number; C?: number };
    parts.push(
      '\\subsection{Sturges}',
      'Intervalos: $m = ' +
        String(mr.m ?? '—') +
        '$, $R = ' +
        String(mr.R ?? '—') +
        '$, $C = ' +
        String(mr.C ?? '—') +
        '$.',
      '',
    );
  }

  parts.push('\\subsection{Tabla de frecuencias}', latexTablaFrecuencias(v));

  parts.push(
    '\\subsection{Gráficos}',
    'Inserte figuras exportadas (PDF/Word) o capturas en \\texttt{figuras/}:',
    '',
    '\\begin{figure}[H]',
    '\\centering',
    '\\fbox{\\parbox{0.88\\linewidth}{\\centering\\vspace{1.2cm}\\textit{Gráfico --- ' +
      etiqueta +
      '}\\vspace{1.2cm}}}',
    '\\caption{' + etiqueta + ' (barras, pastel, histograma u ojiva según tipo)}',
    '\\label{fig:' +
      v.variable.codigo.toLowerCase().replace(/[^a-z0-9]/g, '_') +
      '}',
    '\\end{figure}',
    '',
  );

  const interpretacion = construirParrafosInterpretacion({
    codigo: v.variable.codigo,
    etiqueta: v.variable.etiqueta,
    tipoTabla: v.tabla.tipo,
    nValidos: v.variable.nValidos,
    filas: filasInterp,
    resumen: v.resumen as Record<string, unknown> | undefined,
  });

  if (interpretacion.length > 0) {
    parts.push('\\subsection{Interpretación (muestra)}');
    parts.push('\\textit{Lectura descriptiva; no inferencia sobre $N$.}');
    parts.push('');
    parts.push('\\begin{enumerate}');
    for (const p of interpretacion) {
      parts.push(`\\item ${escaparLatex(p)}`);
    }
    parts.push('\\end{enumerate}', '');
  }

  void esNominal;
  return parts.join('\n');
}

function seccionAnexoCodigo(): string {
  const lines: string[] = [
    '\\appendix',
    '\\chapter{Código fuente relevante}',
    'Fragmentos del monorepo SIAD (referencia para tesis o documentación técnica).',
    '',
  ];

  for (const frag of FRAGMENTOS_CODIGO_INFORME) {
    const lang = frag.lenguaje === 'TSX' ? 'JavaScript' : 'JavaScript';
    lines.push(
      '\\section{' + escaparLatex(frag.titulo) + '}',
      '\\texttt{' + escaparLatex(frag.ruta) + '}',
      '',
      '\\begin{lstlisting}[language=' + lang + ',caption={' + escaparLatex(frag.titulo) + '}]',
      escaparListing(frag.codigo),
      '\\end{lstlisting}',
      '',
    );
  }

  lines.push(
    '\\chapter{Compilación}',
    '\\begin{itemize}',
    '\\item Requisitos: \\LaTeX{} con \\texttt{babel-spanish}, \\texttt{listings}, \\texttt{longtable}.',
    '\\item Comando sugerido: \\texttt{pdflatex SIAD-informe.tex} (dos pasadas para índice).',
    '\\item Gráficos: exporte PDF desde SIAD o guarde PNG en \\texttt{figuras/} y use \\verb|\\includegraphics|.',
    '\\end{itemize}',
  );

  return lines.join('\n');
}

export function generarLatexInforme(reporte: ReporteResumenExport): Buffer {
  const chunks: string[] = [
    latexPreamble(),
    seccionArquitectura(),
    seccionMuestreo(reporte.parametrosMuestreo),
    '\\chapter{Resultados por variable}',
    'Cuadros e interpretación sobre la muestra $n = ' +
      String(reporte.parametrosMuestreo.n ?? '—') +
      '$.',
    '',
  ];

  for (const v of reporte.variables) {
    chunks.push(seccionVariable(v));
  }

  chunks.push(seccionAnexoCodigo(), latexEnd());

  return Buffer.from(chunks.join('\n'), 'utf8');
}

export type { ReporteResumenExport };
