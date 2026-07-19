import type { ReporteVariableDto } from './construir-reporte-variable';
import type { ImagenInforme } from './graficos-export-imagen';

export const ENCABEZADOS_TABLA: Record<string, string> = {
  modalidad: 'Modalidad / valor',
  etiqueta: 'Intervalo',
  Li: 'L_i',
  Ls: 'L_s',
  Xi: 'X_i',
  fi: 'f_i',
  hi: 'h_i',
  hiPorc: 'h_i (%)',
  Fi: 'F_i',
  Hi: 'H_i',
  HiPorc: 'H_i (%)',
};

export const ETIQUETAS_RESUMEN: Record<string, string> = {
  media: 'Media',
  mediana: 'Mediana',
  moda: 'Moda',
  varianza: 'Varianza',
  desviacionEstandar: 'Desv. estándar',
  coeficienteVariacionPorc: 'Coef. variación (%)',
};

export type ReporteResumenExport = {
  muestreoId: string;
  parametrosMuestreo: Record<string, number | string>;
  variables: ReporteVariableDto[];
};

export function encabezadoColumna(key: string): string {
  return ENCABEZADOS_TABLA[key] ?? key;
}

export function formatCelda(columna: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '—';
  if (columna === 'hiPorc' || columna === 'HiPorc') return `${valor}%`;
  return String(valor);
}

export function tipoAnalisis(v: ReporteVariableDto): string {
  const agr = v.variable.agrupacion ?? v.agrupacion;
  if (agr === 'continua') return 'Cuantitativa continua (Sturges)';
  if (agr === 'nominal') return 'Cualitativa nominal';
  return 'Cuantitativa discreta';
}

export function formatearMedida(key: string, val: unknown, esNominal: boolean): string {
  if (key === 'moda') {
    const arr = Array.isArray(val) ? val : [val];
    const texto = arr.map(String).join(', ');
    return esNominal && arr.length > 1 ? `${texto} (empate)` : texto;
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? String(val) : val.toFixed(4).replace(/\.?0+$/, '');
  }
  return String(val);
}

export function filasTabla(v: ReporteVariableDto): Record<string, unknown>[] {
  return v.tabla.filas as Record<string, unknown>[];
}

/** Tabla exportada: categorías ordenadas de mayor a menor f_i. */
export function filasTablaOrdenadas(v: ReporteVariableDto): Record<string, unknown>[] {
  const filas = [...filasTabla(v)];
  const tipo = v.tabla.tipo;
  if (tipo === 'nominal' || tipo === 'discreta') {
    filas.sort((a, b) => Number(b.fi ?? 0) - Number(a.fi ?? 0));
  }
  return filas;
}

export function medidasResumen(v: ReporteVariableDto): { key: string; label: string; valor: string }[] {
  if (!v.resumen || typeof v.resumen !== 'object' || Array.isArray(v.resumen)) return [];
  const esNominal = v.tabla.tipo === 'nominal';
  return Object.entries(v.resumen as Record<string, unknown>)
    .filter(([, val]) => val !== undefined && val !== null)
    .map(([key, val]) => ({
      key,
      label: ETIQUETAS_RESUMEN[key] ?? key,
      valor: formatearMedida(key, val, esNominal),
    }));
}

export type GraficosPorVariable = Map<string, ImagenInforme[]>;
