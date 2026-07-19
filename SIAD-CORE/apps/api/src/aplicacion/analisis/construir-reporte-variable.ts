import type { FilaEgresadoAnalisis } from '@siad/domain';
import {
  etiquetaModalidadDiscreta,
  extraerValoresVariable,
  resumenModaNominal,
  resumenNumerico,
  tablaContinuaSturges,
  tablaDiscreta,
  tablaNominal,
} from '@siad/domain';

export type AgrupacionReporte = 'nominal' | 'discreta' | 'continua';

export interface ReporteVariableDto {
  muestreoId: string;
  variable: {
    codigo: string;
    etiqueta: string;
    naturaleza: string;
    tipo: string;
    tipoPerfil: string;
    nValidos: number;
    agrupacion: AgrupacionReporte;
    agrupacionesPermitidas: ('discreta' | 'continua')[];
  };
  agrupacion?: AgrupacionReporte;
  tabla: { tipo: string; filas: unknown[]; totales: Record<string, number> };
  graficos: Record<string, unknown>;
  resumen?: unknown;
  metodologiaRangos?: Record<string, unknown>;
  sturges?: Record<string, unknown> & { pasos?: unknown[] };
  datosCrudos?: { n: number; min: number | null; max: number | null; valores: number[] };
}

function datosCrudosNumericos(valores: number[]) {
  const sorted = [...valores].sort((a, b) => a - b);
  return {
    n: sorted.length,
    min: sorted[0] ?? null,
    max: sorted[sorted.length - 1] ?? null,
    valores: sorted,
  };
}

/** Construye tabla de frecuencias + datos para gráficos (capa aplicación / informe). */
export function construirReporteVariable(input: {
  codigo: string;
  etiqueta: string;
  tipoPerfil: string;
  egresados: FilaEgresadoAnalisis[];
  muestreoId: string;
  agrupacion: AgrupacionReporte;
  agrupacionesPermitidas?: ('discreta' | 'continua')[];
}): ReporteVariableDto {
  const { codigo, etiqueta, tipoPerfil, egresados, muestreoId, agrupacion, agrupacionesPermitidas } =
    input;
  const raw = extraerValoresVariable(codigo, egresados);

  const variable = {
    codigo,
    etiqueta,
    naturaleza: agrupacion === 'nominal' ? 'cualitativa' : 'cuantitativa',
    tipo: agrupacion === 'nominal' ? 'nominal' : agrupacion,
    tipoPerfil: String(tipoPerfil),
    nValidos: raw.length,
    agrupacion,
    agrupacionesPermitidas: agrupacion === 'nominal' ? [] : agrupacionesPermitidas ?? [],
  };

  if (agrupacion === 'nominal') {
    const valores = raw as string[];
    const { filas, nValidos } = tablaNominal(valores);
    return {
      muestreoId,
      variable: { ...variable, nValidos },
      tabla: { tipo: 'nominal', filas, totales: { fi: nValidos, hi: 1, hiPorc: 100 } },
      graficos: {
        barras: {
          labels: filas.map((f) => f.modalidad),
          fi: filas.map((f) => f.fi),
          hiPorc: filas.map((f) => f.hiPorc),
        },
        pastel: {
          labels: filas.map((f) => f.modalidad),
          hiPorc: filas.map((f) => f.hiPorc),
        },
      },
      resumen: resumenModaNominal(valores),
    };
  }

  if (agrupacion === 'discreta') {
    const redondear = codigo !== 'ANIOS_ESTUDIO';
    const valores = (raw as number[]).map((v) =>
      redondear ? Math.round(Number(v)) : Number(v),
    );
    const { filas, nValidos } = tablaDiscreta(valores, { redondearModalidad: redondear });
    const label = (m: number) => etiquetaModalidadDiscreta(codigo, m);
    return {
      muestreoId,
      variable: { ...variable, nValidos },
      agrupacion,
      datosCrudos: datosCrudosNumericos(valores),
      tabla: { tipo: 'discreta', filas, totales: { fi: nValidos, hi: 1, hiPorc: 100 } },
      graficos: {
        barras: {
          labels: filas.map((f) => label(f.modalidad)),
          fi: filas.map((f) => f.fi),
          hiPorc: filas.map((f) => f.hiPorc),
        },
        ojiva: {
          labels: filas.map((f) => label(f.modalidad)),
          fi: filas.map((f) => f.fi),
          Fi: filas.map((f) => f.Fi),
        },
      },
      resumen: resumenNumerico(valores),
    };
  }

  const enteros = codigo === 'EDAD' || codigo === 'CICLOS_CURSADOS';
  const valores = (raw as number[]).map((v) => (enteros ? Math.round(Number(v)) : Number(v)));
  const { filas, nValidos, sturges } = tablaContinuaSturges(valores, {
    valoresEnteros: enteros,
  });
  return {
    muestreoId,
    variable: { ...variable, nValidos },
    agrupacion: 'continua',
    datosCrudos: datosCrudosNumericos(valores),
    metodologiaRangos: {
      metodo: 'Sturges',
      formulaClases: 'm = redondeo(1 + 3,322 × log10(n))',
      formulaAmplitud: enteros
        ? 'C = ⌈(max − min + 1) / m⌉ (entero, ≥ 1); el último Ls puede superar max pero nunca quedar por debajo'
        : 'C = R / m,  R = max − min',
      intervalos: '[Li, Ls) salvo la última clase, que incluye el máximo',
      ...sturges,
    },
    sturges: sturges as unknown as Record<string, unknown>,
    tabla: { tipo: 'agrupada_sturges', filas, totales: { fi: nValidos, hi: 1, hiPorc: 100 } },
    graficos: {
      histograma: {
        labels: filas.map((f) => f.etiqueta),
        Xi: filas.map((f) => f.Xi),
        hiPorc: filas.map((f) => f.hiPorc),
        fi: filas.map((f) => f.fi),
      },
      ojiva: {
        labels: filas.map((f) => f.etiqueta),
        fi: filas.map((f) => f.fi),
        Fi: filas.map((f) => f.Fi),
      },
    },
    resumen: resumenNumerico(valores),
  };
}
