export interface TrayectoriaInput {
  anioMatricula1: number | null;
  semestreMatricula1: number | null;
  anioEgreso: number | null;
  semestreEgreso: number | null;
}

/** Índice lineal de semestre académico (2 ciclos por año). */
export function indiceSemestreAcademico(anio: number, semestre: number): number {
  return anio * 2 + (semestre - 1);
}

/**
 * Ciclos (semestres académicos) desde primera matrícula hasta egreso, inclusive.
 * Cada año tiene 2 ciclos (semestre 1 y 2).
 */
export function calcularCiclosCursados(input: TrayectoriaInput): number | null {
  const { anioMatricula1, semestreMatricula1, anioEgreso, semestreEgreso } = input;
  if (
    anioMatricula1 == null ||
    semestreMatricula1 == null ||
    anioEgreso == null ||
    semestreEgreso == null
  ) {
    return null;
  }
  if (semestreMatricula1 !== 1 && semestreMatricula1 !== 2) return null;
  if (semestreEgreso !== 1 && semestreEgreso !== 2) return null;
  const inicio = indiceSemestreAcademico(anioMatricula1, semestreMatricula1);
  const fin = indiceSemestreAcademico(anioEgreso, semestreEgreso);
  if (fin < inicio) return null;
  return fin - inicio + 1;
}

/** Años de estudio = ciclos / 2 (permite 5,5; 6; etc.). */
export function calcularAniosEstudioDesdeCiclos(ciclos: number): number {
  return ciclos / 2;
}

export function etiquetaSemestreEgreso(semestre: number): string {
  if (semestre === 1) return '1 (Impar)';
  if (semestre === 2) return '2 (Par)';
  return String(semestre);
}
