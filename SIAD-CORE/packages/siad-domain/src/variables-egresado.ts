import {
  calcularAniosEstudioDesdeCiclos,
  calcularCiclosCursados,
  etiquetaSemestreEgreso,
} from './trayectoria';

/** Campos mínimos para tablas de frecuencia (población o muestra). */
export interface FilaEgresadoAnalisis {
  distrito: string | null;
  sexo: string | null;
  semestreEgreso: number | null;
  anioMatricula1: number | null;
  semestreMatricula1: number | null;
  anioEgreso: number | null;
  escuelaAcademica: string | null;
  edad: number | null;
  promedioFinal: number | null;
}

export function valorVariableEgresado(
  codigo: string,
  e: FilaEgresadoAnalisis,
): string | number | null {
  switch (codigo) {
    case 'DISTRITO':
      return e.distrito?.trim() ? e.distrito.trim() : null;
    case 'SEXO':
      return e.sexo?.trim() ? e.sexo.trim() : null;
    case 'ESCUELA_ACADEMICA':
      return e.escuelaAcademica?.trim() ? e.escuelaAcademica.trim() : null;
    case 'EDAD':
      return e.edad != null ? Number(e.edad) : null;
    case 'PROMEDIO_FINAL':
      return e.promedioFinal != null ? Number(e.promedioFinal) : null;
    case 'SEMESTRE_EGRESO':
      return e.semestreEgreso != null ? Number(e.semestreEgreso) : null;
    case 'ANIO_MATRICULA1':
      return e.anioMatricula1 != null ? Number(e.anioMatricula1) : null;
    case 'CICLOS_CURSADOS': {
      const c = calcularCiclosCursados({
        anioMatricula1: e.anioMatricula1,
        semestreMatricula1: e.semestreMatricula1,
        anioEgreso: e.anioEgreso,
        semestreEgreso: e.semestreEgreso,
      });
      return c != null ? c : null;
    }
    case 'ANIOS_ESTUDIO': {
      const c = calcularCiclosCursados({
        anioMatricula1: e.anioMatricula1,
        semestreMatricula1: e.semestreMatricula1,
        anioEgreso: e.anioEgreso,
        semestreEgreso: e.semestreEgreso,
      });
      return c != null ? calcularAniosEstudioDesdeCiclos(c) : null;
    }
    default:
      return null;
  }
}

export function extraerValoresVariable(
  codigo: string,
  egresados: FilaEgresadoAnalisis[],
): (string | number)[] {
  const out: (string | number)[] = [];
  for (const e of egresados) {
    const v = valorVariableEgresado(codigo, e);
    if (v !== null && v !== undefined) out.push(v);
  }
  return out;
}

export function etiquetaModalidadDiscreta(codigo: string, modalidad: number): string {
  if (codigo === 'SEMESTRE_EGRESO') return etiquetaSemestreEgreso(modalidad);
  if (codigo === 'ANIOS_ESTUDIO') {
    return Number.isInteger(modalidad) ? String(modalidad) : modalidad.toFixed(1);
  }
  return String(modalidad);
}
