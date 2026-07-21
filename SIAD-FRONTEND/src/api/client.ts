/** En dev, por defecto usa el proxy de Vite (/api/v1) para que las descargas sean mismo origen (Chrome + Word). */
const base =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? '/api/v1' : 'http://localhost:3000/api/v1');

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

export type ProgresoDescargaCallback = (pct: number, mensaje: string) => void;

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
  descargarReporteWord: async (
    agrupacionEdad: AgrupacionModo = 'discreta',
    agrupacionAnios: AgrupacionModo = 'continua',
    onProgreso?: ProgresoDescargaCallback,
  ) => {
    await descargarArchivoInforme(
      `/reporte/exportar/word?agrupacionEdad=${agrupacionEdad}&agrupacionAnios=${agrupacionAnios}`,
      'docx',
      onProgreso,
    );
  },
  /**
   * Chrome bloquea a menudo .docx vía blob tras fetch largo (cross-origin).
   * Disparar en el mismo tick del clic del botón, sin await previo.
   */
  iniciarDescargaWordEnServidor(
    agrupacionEdad: AgrupacionModo = 'discreta',
    agrupacionAnios: AgrupacionModo = 'continua',
  ): boolean {
    if (!esChrome()) return false;
    const path = `/reporte/exportar/word?agrupacionEdad=${agrupacionEdad}&agrupacionAnios=${agrupacionAnios}`;
    dispararEnlaceDescargaApi(path);
    return true;
  },
  acompanarProgresoDescargaServidor(onProgreso?: ProgresoDescargaCallback): Promise<void> {
    return simularProgresoDescargaServidor(onProgreso);
  },
  esNavegadorChrome: esChrome,
  descargarReportePdf: async (
    agrupacionEdad: AgrupacionModo = 'discreta',
    agrupacionAnios: AgrupacionModo = 'continua',
    onProgreso?: ProgresoDescargaCallback,
  ) => {
    await descargarArchivoInforme(
      `/reporte/exportar/pdf?agrupacionEdad=${agrupacionEdad}&agrupacionAnios=${agrupacionAnios}`,
      'pdf',
      onProgreso,
    );
  },
  descargarReporteLatex: async (
    agrupacionEdad: AgrupacionModo = 'discreta',
    agrupacionAnios: AgrupacionModo = 'continua',
    onProgreso?: ProgresoDescargaCallback,
  ) => {
    await descargarArchivoInforme(
      `/reporte/exportar/latex?agrupacionEdad=${agrupacionEdad}&agrupacionAnios=${agrupacionAnios}`,
      'tex',
      onProgreso,
    );
  },
};

function nombreInformeLocal(ext: 'docx' | 'pdf' | 'tex', sugerido?: string): string {
  if (sugerido?.trim()) {
    return sugerido.replace(/[^\w.\-áéíóúñÁÉÍÓÚÑ ]/g, '_');
  }
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return `SIAD-informe-${stamp}.${ext}`;
}

function esChrome(): boolean {
  const ua = navigator.userAgent;
  return /Chrome\//i.test(ua) && !/Edg\//i.test(ua);
}

function dispararEnlaceDescargaApi(path: string) {
  const url = `${base}${path}`;
  const a = document.createElement('a');
  a.href = url;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function simularProgresoDescargaServidor(onProgreso?: ProgresoDescargaCallback): Promise<void> {
  const avance = (pct: number, mensaje: string) => onProgreso?.(pct, mensaje);
  avance(12, 'Generando Word en el servidor…');
  let simPct = 12;
  const timer = window.setInterval(() => {
    simPct = Math.min(94, simPct + (simPct < 50 ? 2.5 : 1.2));
    const mensaje =
      simPct < 35
        ? 'Calculando tablas de frecuencia…'
        : simPct < 58
          ? 'Generando gráficos…'
          : simPct < 78
            ? 'Armando el documento…'
            : 'Chrome descargará al terminar el servidor…';
    avance(Math.round(simPct), mensaje);
  }, 520);
  return new Promise((resolve) => {
    window.setTimeout(() => {
      window.clearInterval(timer);
      avance(100, 'Revise el icono de descargas (↓) en Chrome.');
      resolve();
    }, 32_000);
  });
}

/** Descarga clásica: blob mismo origen o Edge. */
function descargarConEnlace(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function guardarBlobEnDisco(blob: Blob, nombre: string, mime: string) {
  // Chrome a menudo marca "Permisos insuficientes" con showSaveFilePicker
  // (políticas, carpeta protegida, gesto de usuario perdido tras fetch largo).
  // Edge suele ir bien con el enlace; usamos el mismo camino en Chrome.
  if (!esChrome() && typeof window.showSaveFilePicker === 'function') {
    const types =
      mime === 'application/pdf'
        ? [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } as Record<string, string[]> }]
        : [
            {
              description: 'Word',
              accept: {
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
              } as Record<string, string[]>,
            },
          ];
    try {
      const handle = await window.showSaveFilePicker({ suggestedName: nombre, types });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (e) {
      const err = e as DOMException;
      if (err.name === 'AbortError') throw new Error('Descarga cancelada');
    }
  }

  descargarConEnlace(blob, nombre);
}

async function descargarArchivoInforme(
  path: string,
  fallbackExt: 'docx' | 'pdf' | 'tex',
  onProgreso?: ProgresoDescargaCallback,
) {
  const avance = (pct: number, mensaje: string) => onProgreso?.(pct, mensaje);

  avance(5, 'Conectando con el servidor…');

  let simPct = 5;
  let terminado = false;
  const timer = window.setInterval(() => {
    if (terminado) return;
    simPct = Math.min(88, simPct + (simPct < 45 ? 2.2 : simPct < 70 ? 1.2 : 0.5));
    const mensaje =
      simPct < 30
        ? 'Calculando tablas de frecuencia…'
        : simPct < 55
          ? fallbackExt === 'tex'
            ? 'Armando documento LaTeX…'
            : 'Generando gráficos…'
          : simPct < 75
            ? 'Armando el documento…'
            : 'Finalizando, casi listo…';
    avance(Math.round(simPct), mensaje);
  }, 480);

  try {
    const res = await fetch(`${base}${path}`);
    terminado = true;
    window.clearInterval(timer);

    avance(90, 'Recibiendo archivo…');

    const ct = (res.headers.get('Content-Type') ?? '').toLowerCase();
    if (!res.ok) {
      const text = await res.text();
      throw new Error(mensajeErrorApi(text || res.statusText));
    }
    if (ct.includes('json') || ct.includes('text/html')) {
      const text = await res.text();
      throw new Error(mensajeErrorApi(text || 'La API no devolvió un archivo válido'));
    }

    const blob = await res.blob();
    avance(96, 'Preparando descarga en su equipo…');

    if (blob.size < 800) {
      throw new Error('El archivo generado está vacío. ¿Hay muestra activa? Calcule la muestra antes de exportar.');
    }
    const mime =
      fallbackExt === 'pdf'
        ? 'application/pdf'
        : fallbackExt === 'tex'
          ? 'application/x-tex'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const dispo = res.headers.get('Content-Disposition');
    const match = dispo?.match(/filename="?([^";]+)"?/i);
    const nombre = nombreInformeLocal(fallbackExt, match?.[1]);

    if (fallbackExt === 'docx') {
      const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
      if (head[0] !== 0x50 || head[1] !== 0x4b) {
        throw new Error(
          'El Word generado no es válido. Pruebe de nuevo; si persiste, use PDF o exporte sin tener Word abierto.',
        );
      }
    }

    const archivo = new Blob([blob], { type: mime });
    await guardarBlobEnDisco(archivo, nombre, mime);

    avance(100, 'Descarga iniciada correctamente');
  } finally {
    terminado = true;
    window.clearInterval(timer);
  }
}
