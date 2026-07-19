export type TipoEstadisticoPerfil =
  | 'cualitativa_nominal'
  | 'cuantitativa_discreta'
  | 'cuantitativa_continua';

export type TipoDatoInferido = 'texto' | 'entero' | 'decimal' | 'fecha' | 'mixto' | 'vacio';

export interface AnalisisColumnaSugerido {
  tipoEstadistico: TipoEstadisticoPerfil;
  agrupacionesPermitidas?: ('discreta' | 'continua')[];
  graficos: string[];
  descripcion: string;
}

function esEntero(n: number): boolean {
  return Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
}

/** Infiere el tipo de dato a partir de valores no nulos de una columna. */
export function inferirTipoDatoColumna(valores: unknown[]): TipoDatoInferido {
  const muestra = valores.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (muestra.length === 0) return 'vacio';

  let fechas = 0;
  let enteros = 0;
  let decimales = 0;
  let textos = 0;

  for (const v of muestra) {
    if (v instanceof Date) {
      fechas++;
      continue;
    }
    if (typeof v === 'number') {
      if (esEntero(v)) enteros++;
      else decimales++;
      continue;
    }
    const s = String(v).trim();
    const n = Number(s);
    if (s !== '' && !Number.isNaN(n)) {
      if (esEntero(n)) enteros++;
      else decimales++;
    } else if (/^\d{4}-\d{2}-\d{2}/.test(s) || /^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) {
      fechas++;
    } else {
      textos++;
    }
  }

  const total = fechas + enteros + decimales + textos;
  if (total === 0) return 'vacio';
  const umbral = total * 0.85;
  if (fechas >= umbral) return 'fecha';
  if (enteros >= umbral) return 'entero';
  if (decimales >= umbral) return 'decimal';
  if (textos >= umbral) return 'texto';
  return 'mixto';
}

/** Sugiere tablas y gráficos según tipo de dato y cardinalidad. */
export function sugerirAnalisisColumna(
  tipoDato: TipoDatoInferido,
  cardinalidad: number,
  nValidos: number,
): AnalisisColumnaSugerido {
  if (tipoDato === 'texto' || tipoDato === 'mixto') {
    return {
      tipoEstadistico: 'cualitativa_nominal',
      graficos: ['barras', 'pastel'],
      descripcion: `Tabla nominal (f_i, h_i, h_i %); barras y pastel (${cardinalidad} modalidades distintas en muestra).`,
    };
  }
  if (tipoDato === 'fecha') {
    return {
      tipoEstadistico: 'cualitativa_nominal',
      graficos: ['barras'],
      descripcion: 'Metadato temporal; en v1 no se agrupa por fecha automáticamente.',
    };
  }
  if (tipoDato === 'decimal') {
    return {
      tipoEstadistico: 'cuantitativa_continua',
      graficos: ['histograma', 'ojiva'],
      descripcion: 'Tabla agrupada (Sturges), histograma y ojiva; medidas de tendencia y dispersión.',
    };
  }
  if (cardinalidad <= 12 && nValidos > 0) {
    return {
      tipoEstadistico: 'cuantitativa_discreta',
      graficos: ['barras', 'ojiva'],
      descripcion: `Tabla discreta (${cardinalidad} valores distintos); barras y ojiva.`,
    };
  }
  return {
    tipoEstadistico: 'cuantitativa_discreta',
    agrupacionesPermitidas: ['discreta', 'continua'],
    graficos: ['barras', 'ojiva'],
    descripcion:
      'Discreta (valor exacto) o continua (Sturges) según el informe; barras/ojiva o histograma.',
  };
}

export function contarValoresDistintos(valores: unknown[]): number {
  const set = new Set<string>();
  for (const v of valores) {
    if (v === null || v === undefined) continue;
    set.add(String(v).trim());
  }
  return set.size;
}
