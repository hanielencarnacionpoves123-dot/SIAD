export type FragmentoCodigo = {
  id: string;
  titulo: string;
  ruta: string;
  lenguaje: 'TypeScript' | 'TSX';
  codigo: string;
};

/** Fragmentos estables para anexo LaTeX (motor @siad/domain y orquestación API). */
export const FRAGMENTOS_CODIGO_INFORME: FragmentoCodigo[] = [
  {
    id: 'muestreo-n',
    titulo: 'Tamaño muestral finito ($n_0$, $n_f$, $n$)',
    ruta: 'packages/siad-domain/src/muestreo.ts',
    lenguaje: 'TypeScript',
    codigo: `export function calcularTamanoMuestra(params, ZOverride?) {
  const { N, nivelConfianza, errorMaximo, p } = params;
  const { Z } = calcularZDesdeNivelConfianza(nivelConfianza);
  const q = 1 - p;
  const e = errorMaximo;
  const numerador = Z ** 2 * p * q * N;
  const denominador = e ** 2 * (N - 1) + Z ** 2 * p * q;
  const n0 = numerador / denominador;
  const nf = n0 / (1 + n0 / N);
  let n = Math.round(nf);
  return { Z, q, n0, nf, n };
}`,
  },
  {
    id: 'muestreo-mas',
    titulo: 'M.A.S. sin reemplazo (semilla reproducible)',
    ruta: 'packages/siad-domain/src/muestreo.ts',
    lenguaje: 'TypeScript',
    codigo: `export function seleccionMas(N: number, n: number, semilla: number): number[] {
  const random = createSeededRandom(semilla);
  const ids = Array.from({ length: N }, (_, i) => i + 1);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, n).sort((a, b) => a - b);
}`,
  },
  {
    id: 'sturges',
    titulo: 'Regla de Sturges ($m$, $R$, $C$)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    lenguaje: 'TypeScript',
    codigo: `export function sturgesMeta(valores: number[]) {
  const minRaw = Math.min(...valores);
  const maxRaw = Math.max(...valores);
  const n = valores.length;
  const log10n = Math.log10(n);
  const mDecimal = 1 + 3.322 * log10n;
  const m = Math.max(1, Math.round(mDecimal));
  const R = maxRaw - minRaw;
  const C = R / m;
  return { min: minRaw, max: maxRaw, m, R, C, pasos: [/* … */] };
}`,
  },
  {
    id: 'frec-nominal',
    titulo: 'Tabla nominal ($f_i$, $h_i$)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    lenguaje: 'TypeScript',
    codigo: `export function tablaNominal(valores: string[]) {
  const nValidos = valores.length;
  const counts = new Map<string, number>();
  for (const v of valores) counts.set(v, (counts.get(v) ?? 0) + 1);
  const filas = [...counts.entries()].map(([modalidad, fi]) => {
    const hi = fi / nValidos;
    return { modalidad, fi, hi, hiPorc: hi * 100 };
  });
  return { filas, nValidos };
}`,
  },
  {
    id: 'medidas',
    titulo: 'Medidas de resumen (media, CV, etc.)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    lenguaje: 'TypeScript',
    codigo: `export function resumenNumerico(valores: number[]) {
  const media = sum / n;
  const varianza = n > 1
    ? valores.reduce((acc, x) => acc + (x - media) ** 2, 0) / (n - 1) : 0;
  const desviacionEstandar = Math.sqrt(varianza);
  const coeficienteVariacionPorc =
    media !== 0 ? (desviacionEstandar / media) * 100 : null;
  return { media, mediana, moda, varianza, desviacionEstandar, coeficienteVariacionPorc };
}`,
  },
  {
    id: 'reporte-api',
    titulo: 'Armado del reporte por variable',
    ruta: 'apps/api/src/aplicacion/analisis/construir-reporte-variable.ts',
    lenguaje: 'TypeScript',
    codigo: `export function construirReporteVariable(input) {
  // Extrae valores de egresados según perfil UNHEVAL
  // tablaNominal | tablaDiscreta | tablaContinuaSturges
  // resumenNumerico / resumenModaNominal
  // Payload graficos: barras, pastel, ojiva, histograma
  return { variable, tabla, graficos, resumen, metodologiaRangos };
}`,
  },
  {
    id: 'graficos-export',
    titulo: 'Gráficos en Word/PDF (QuickChart)',
    ruta: 'apps/api/src/aplicacion/analisis/graficos-export-imagen.ts',
    lenguaje: 'TypeScript',
    codigo: `async function quickChart(config: object): Promise<Buffer | null> {
  const url = \`https://quickchart.io/chart?format=png&c=\${encodeURIComponent(JSON.stringify(config))}\`;
  const res = await fetch(url);
  return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
}`,
  },
  {
    id: 'ui-graficos',
    titulo: 'Gráficos interactivos (Recharts)',
    ruta: 'SIAD-FRONTEND/src/features/analisis/VariableReporte.tsx',
    lenguaje: 'TSX',
    codigo: `// Barras (f_i), pastel (h_i %), histograma, ojiva (f_i + F_i acumulada)
<BarChart data={barData}>...</BarChart>
<PieChart>...</PieChart>
<ComposedChart data={ojivaData}>
  <Bar dataKey="fi" />
  <Line dataKey="Fi" />
</ComposedChart>`,
  },
];
