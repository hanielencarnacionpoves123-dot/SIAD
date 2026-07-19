import * as XLSX from 'xlsx';

export function parseDateExcel(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'number') {
    const d = XLSX.SSF.parse_date_code(value);
    if (d) return new Date(d.y, d.m - 1, d.d);
  }
  return null;
}

export interface FilaExcelEgresado {
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  escuelaAcademica: string | null;
  sede: string | null;
  fechaNacimiento: Date | null;
  edad: number | null;
  sexo: string | null;
  anioEgreso: number | null;
  semestreEgreso: number | null;
  promedioFinal: number | null;
  anioMatricula1: number | null;
  semestreMatricula1: number | null;
}

export function mapearFilaEgresado(row: Record<string, unknown>): FilaExcelEgresado {
  return {
    departamento: row.DEPARTAMENTO != null ? String(row.DEPARTAMENTO) : null,
    provincia: row.PROVINCIA != null ? String(row.PROVINCIA) : null,
    distrito: row.DISTRITO != null ? String(row.DISTRITO) : null,
    escuelaAcademica: row.ESCUELA_ACADEMICA != null ? String(row.ESCUELA_ACADEMICA) : null,
    sede: row.SEDE != null ? String(row.SEDE) : null,
    fechaNacimiento: parseDateExcel(row.FECHA_NACIMIENTO),
    edad: row.EDAD != null ? Number(row.EDAD) : null,
    sexo: row.SEXO != null ? String(row.SEXO) : null,
    anioEgreso: row.ANIO_EGRESO != null ? Number(row.ANIO_EGRESO) : null,
    semestreEgreso: row.SEMESTRE_EGRESO != null ? Number(row.SEMESTRE_EGRESO) : null,
    promedioFinal: row.PROMEDIO_FINAL != null ? Number(row.PROMEDIO_FINAL) : null,
    anioMatricula1: row.ANIO_MATRICULA1 != null ? Number(row.ANIO_MATRICULA1) : null,
    semestreMatricula1:
      row.SEMESTRE_MATRICULA1 != null ? Number(row.SEMESTRE_MATRICULA1) : null,
  };
}

export interface LecturaExcelResult {
  nombreHoja: string;
  encabezados: string[];
  filas: Record<string, unknown>[];
  filasEgresado: FilaExcelEgresado[];
}

export function leerExcelEgresados(buffer: Buffer): LecturaExcelResult {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const nombreHoja = wb.SheetNames[0]!;
  const sheet = wb.Sheets[nombreHoja]!;
  const filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
  const encabezados =
    filas.length > 0
      ? Object.keys(filas[0]!)
      : XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: null })[0]?.map(String) ??
        [];
  const filasEgresado = filas.map(mapearFilaEgresado);
  return { nombreHoja, encabezados, filas, filasEgresado };
}

export const COLUMNAS_UNHEVAL_REQUERIDAS = [
  'ESCUELA_ACADEMICA',
  'EDAD',
  'PROMEDIO_FINAL',
] as const;

export function validarEncabezadosUnheval(encabezados: string[]): string[] {
  const set = new Set(encabezados.map((h) => h.trim().toUpperCase()));
  const faltantes: string[] = [];
  for (const req of COLUMNAS_UNHEVAL_REQUERIDAS) {
    if (!set.has(req)) faltantes.push(req);
  }
  return faltantes;
}
