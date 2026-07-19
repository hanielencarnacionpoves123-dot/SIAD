const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

/** Extrae mensaje legible de respuestas Nest (JSON o texto). */
export function mensajeErrorApi(texto: string): string {
  try {
    const j = JSON.parse(texto) as { message?: string | string[] };
    if (Array.isArray(j.message)) return j.message.join(' ');
    if (typeof j.message === 'string') {
      if (j.message.includes('configuracion_siad does not exist')) {
        return 'Falta la tabla configuracion_siad en PostgreSQL. Ejecute: cd SIAD-CORE/apps/api && npx prisma db push';
      }
      const corto = j.message.split('\n').find((l) => l.includes('does not exist') || l.includes('Invalid'));
      return corto ?? j.message.slice(0, 400);
    }
  } catch {
    /* no JSON */
  }
  return texto.length > 400 ? `${texto.slice(0, 400)}…` : texto;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(mensajeErrorApi(text || res.statusText));
  }
  return res.json() as Promise<T>;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  return request<T>(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
}
export type DbHealth = {
  status: string;
  database: string;
  latencyMs?: number;
  egresados?: number;
  message?: string;
};

export type PoblacionResumen = {
  poblacion: {
    N: number;
    fuente: string;
    nombre: string;
    importadoEn?: string | null;
  };
  variablesDisponibles: { codigo: string; tipo: string; etiqueta: string }[];
};

export type ModuloInforme = {
  id: string;
  titulo: string;
  ruta: string;
  responsabilidad: string;
  funcionesClave?: string[];
  categoria?: string;
  orden?: number;
};

export type ColumnaDataset = {
  encabezado: string;
  tipoDatoInferido: string;
  valoresDistintos: number;
  nValidos: number;
  enPerfil: boolean;
  codigoVariable?: string;
  etiqueta?: string;
  tipoEstadistico?: string;
  graficosSugeridos: string[];
  analisisDescripcion: string;
  seleccionada: boolean;
  esDerivada: boolean;
};

export type DatasetEstado = {
  poblacionN: number;
  nombreArchivo: string | null;
  importadoEn: string | null;
  variablesSeleccionadas: string[];
  requiereImportacion: boolean;
};

export type DatasetPreview = {
  nombreArchivo: string;
  nombreHoja: string;
  N: number;
  encabezados: string[];
  columnas: ColumnaDataset[];
  validoUnheval: boolean;
  columnasFaltantes: string[];
};
export type MuestreoResult = {
  parametros: Record<string, number | string>;
  muestreoId: string;
};

export type ReporteResumen = {
  muestreoId: string;
  parametrosMuestreo: Record<string, number | string>;
  variables: ReporteVariable[];
};

export type ReporteVariable = {
  variable: {
    codigo: string;
    etiqueta: string;
    nValidos: number;
    tipo: string;
    agrupacion?: string;
    agrupacionesPermitidas?: string[];
  };
  agrupacion?: string;
  tabla: { tipo: string; filas: Record<string, unknown>[] };
  graficos: Record<string, { labels?: string[]; fi?: number[]; hiPorc?: number[]; Fi?: number[]; Xi?: number[] }>;
  resumen?: Record<string, unknown>;
  sturges?: Record<string, number | boolean | undefined> & {
    pasos?: {
      magnitud: string;
      expresion: string;
      valorDecimal: number;
      reglaRedondeo: string;
      valorAplicado: number;
    }[];
  };
  metodologiaRangos?: Record<string, string | number | boolean | undefined> & {
    pasos?: {
      magnitud: string;
      expresion: string;
      valorDecimal: number;
      reglaRedondeo: string;
      valorAplicado: number;
    }[];
  };
  datosCrudos?: { n: number; min: number | null; max: number | null; valores: number[] };
};

export type AgrupacionModo = 'discreta' | 'continua';

export const api = {
  healthDb: () => requestJson<DbHealth>('/health/db'),
  poblacion: () => requestJson<PoblacionResumen>('/poblacion/resumen'),
  modulosCodigo: () => requestJson<{ modulos: ModuloInforme[] }>('/analisis/modulos-codigo'),
  datasetEstado: () => requestJson<DatasetEstado>('/datasets/estado'),
  datasetColumnas: () => requestJson<{ N: number; columnas: ColumnaDataset[] }>('/datasets/columnas'),
  datasetPreview: async (file: File) => {
    const fd = new FormData();
    fd.append('archivo', file);
    return request<DatasetPreview>('/datasets/preview', { method: 'POST', body: fd });
  },
  datasetImportar: async (file: File, codigos: string[]) => {
    const fd = new FormData();
    fd.append('archivo', file);
    fd.append('variables', JSON.stringify(codigos));
    return request<Record<string, unknown>>('/datasets/importar', { method: 'POST', body: fd });
  },
  datasetLimpiar: () => requestJson<{ ok: boolean; N: number }>('/datasets/limpiar', { method: 'POST', body: '{}' }),
  guardarVariablesAnalisis: (codigos: string[]) =>
    requestJson<{ variablesSeleccionadas: string[] }>('/analisis/variables', {
      method: 'PUT',
      body: JSON.stringify({ codigos }),
    }),
  calcularMuestreo: () =>
    requestJson<MuestreoResult>('/muestreo/calcular', { method: 'POST', body: '{}' }),
  reporteResumen: (
    agrupacionEdad: AgrupacionModo = 'discreta',
    agrupacionAnios: AgrupacionModo = 'continua',
  ) =>
    requestJson<ReporteResumen>(
      `/reporte/resumen?agrupacionEdad=${agrupacionEdad}&agrupacionAnios=${agrupacionAnios}`,
    ),
  reporteVariable: (codigo: string, agrupacion?: AgrupacionModo) => {
    const q = agrupacion ? `?agrupacion=${agrupacion}` : '';
    return requestJson<ReporteVariable>(`/reporte/variable/${codigo}${q}`);
  },
};
