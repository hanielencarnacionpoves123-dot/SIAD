import type { ReporteVariableDto } from './construir-reporte-variable';

const PALETA = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0891b2', '#4f46e5', '#64748b'];

export type ImagenInforme = { titulo: string; buffer: Buffer };

function acortar(texto: string, max = 32): string {
  const t = String(texto);
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

function topMasOtros(labels: string[], values: number[], topN: number) {
  const pairs = labels.map((label, i) => ({ label, value: values[i] ?? 0 }));
  pairs.sort((a, b) => b.value - a.value);
  const top = pairs.slice(0, topN);
  const rest = pairs.slice(topN);
  if (rest.length === 0) {
    return { labels: top.map((p) => p.label), values: top.map((p) => p.value) };
  }
  const otrosVal = rest.reduce((s, p) => s + p.value, 0);
  return {
    labels: [...top.map((p) => p.label), `Otros (${rest.length} categorías)`],
    values: [...top.map((p) => p.value), Math.round(otrosVal * 1000) / 1000],
  };
}

async function quickChart(config: object, width = 560, height = 340): Promise<Buffer | null> {
  try {
    const url = `https://quickchart.io/chart?width=${width}&height=${height}&backgroundColor=white&devicePixelRatio=2&format=png&c=${encodeURIComponent(JSON.stringify(config))}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

function cfgBarras(labels: string[], fi: number[], horizontal: boolean, titulo: string): object {
  const labs = labels.map((l) => acortar(String(l), horizontal ? 40 : 22));
  return {
    type: 'bar',
    data: {
      labels: labs,
      datasets: [{ data: fi, backgroundColor: '#2563eb', borderRadius: 4 }],
    },
    options: {
      plugins: {
        legend: { display: false },
        title: { display: true, text: titulo, font: { size: 13 } },
      },
      legend: { display: false },
      ...(horizontal
        ? {
            indexAxis: 'y' as const,
            scales: { x: { beginAtZero: true }, y: { ticks: { font: { size: 9 } } } },
          }
        : {
            scales: {
              x: { ticks: { maxRotation: 50, minRotation: 40, font: { size: 8 } } },
              y: { beginAtZero: true },
            },
          }),
    },
  };
}

function cfgPastel(labels: string[], valores: number[]): object {
  const labs = labels.map((l) => acortar(String(l), 28));
  return {
    type: 'doughnut',
    data: {
      labels: labs,
      datasets: [
        {
          data: valores,
          backgroundColor: labs.map((_, i) => PALETA[i % PALETA.length]),
        },
      ],
    },
    options: {
      layout: { padding: 8 },
      plugins: {
        title: {
          display: true,
          text: 'Participación (h_i %) — principales categorías',
          font: { size: 13 },
        },
        legend: {
          position: 'right' as const,
          align: 'center' as const,
          labels: { boxWidth: 14, padding: 10, font: { size: 9 } },
        },
      },
    },
  };
}

function cfgHistograma(labels: string[], hiPorc: number[]): object {
  return {
    type: 'bar',
    data: {
      labels: labels.map((l) => acortar(String(l), 18)),
      datasets: [{ data: hiPorc, backgroundColor: '#7c3aed', borderRadius: 4 }],
    },
    options: {
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Histograma (h_i % por intervalo)', font: { size: 13 } },
      },
      legend: { display: false },
      scales: {
        x: { ticks: { maxRotation: 45, minRotation: 35, font: { size: 8 } } },
        y: { beginAtZero: true, title: { display: true, text: '%' } },
      },
    },
  };
}

function cfgOjiva(labels: string[], fi: number[], Fi: number[]): object {
  return {
    type: 'bar',
    data: {
      labels: labels.map((l) => acortar(String(l), 16)),
      datasets: [
        { type: 'bar', data: fi, backgroundColor: '#93c5fd', yAxisID: 'y' },
        {
          type: 'line',
          data: Fi,
          borderColor: '#059669',
          backgroundColor: '#059669',
          yAxisID: 'y1',
          tension: 0.2,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Ojiva (f_i y F_i)', font: { size: 13 } },
      },
      legend: { display: false },
      scales: {
        y: { type: 'linear', position: 'left', beginAtZero: true },
        y1: { type: 'linear', position: 'right', beginAtZero: true, grid: { drawOnChartArea: false } },
        x: { ticks: { maxRotation: 40, minRotation: 30, font: { size: 8 } } },
      },
    },
  };
}

/** Genera PNG de gráficos para Word/PDF (QuickChart), ordenados y agrupados si hay muchas categorías. */
export async function imagenesGraficosVariable(v: ReporteVariableDto): Promise<ImagenInforme[]> {
  const g = v.graficos as {
    barras?: { labels?: string[]; fi?: number[] };
    pastel?: { labels?: string[]; hiPorc?: number[] };
    histograma?: { labels?: string[]; hiPorc?: number[] };
    ojiva?: { labels?: string[]; fi?: number[]; Fi?: number[] };
  };

  const out: ImagenInforme[] = [];
  const esNominal = v.tabla.tipo === 'nominal';

  if (g.barras?.labels?.length && g.barras.fi?.length) {
    const raw = topMasOtros(g.barras.labels, g.barras.fi, esNominal ? 12 : 20);
    const h = esNominal
      ? Math.min(640, 80 + raw.labels.length * 26)
      : Math.min(420, 100 + raw.labels.length * 14);
    const buf = await quickChart(
      cfgBarras(
        raw.labels,
        raw.values,
        esNominal,
        esNominal ? 'Frecuencias (f_i) — ordenadas' : 'Distribución de frecuencias (f_i)',
      ),
      580,
      h,
    );
    if (buf) out.push({ titulo: 'Gráfico de barras', buffer: buf });
  }

  if (g.pastel?.labels?.length && g.pastel.hiPorc?.length && esNominal) {
    const compact = topMasOtros(g.pastel.labels, g.pastel.hiPorc, 8);
    const buf = await quickChart(cfgPastel(compact.labels, compact.values), 620, 420);
    if (buf) out.push({ titulo: 'Gráfico circular (resumen %)', buffer: buf });
  }

  if (g.histograma?.labels?.length && g.histograma.hiPorc?.length) {
    const buf = await quickChart(cfgHistograma(g.histograma.labels, g.histograma.hiPorc), 560, 340);
    if (buf) out.push({ titulo: 'Histograma', buffer: buf });
  }

  if (g.ojiva?.labels?.length && g.ojiva.fi?.length && g.ojiva.Fi?.length) {
    const buf = await quickChart(cfgOjiva(g.ojiva.labels, g.ojiva.fi, g.ojiva.Fi), 560, 340);
    if (buf) out.push({ titulo: 'Ojiva', buffer: buf });
  }

  return out;
}

export async function imagenesGraficosReporte(variables: ReporteVariableDto[]): Promise<Map<string, ImagenInforme[]>> {
  const map = new Map<string, ImagenInforme[]>();
  for (const v of variables) {
    map.set(v.variable.codigo, await imagenesGraficosVariable(v));
  }
  return map;
}
