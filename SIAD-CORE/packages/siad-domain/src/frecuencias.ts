import { roundTo } from './math';
import type {
  FilaFrecuenciaContinua,
  FilaFrecuenciaDiscreta,
  FilaFrecuenciaNominal,
  ResumenNumerico,
  SturgesMeta,
  SturgesPasoCalculo,
} from './types';

function redondearFilas<T extends { hi?: number; Hi?: number; hiPorc?: number; HiPorc?: number }>(
  fila: T,
): T {
  if (fila.hi !== undefined) fila.hi = roundTo(fila.hi, 3);
  if (fila.Hi !== undefined) fila.Hi = roundTo(fila.Hi, 3);
  if (fila.hiPorc !== undefined) fila.hiPorc = roundTo(fila.hiPorc, 3);
  if (fila.HiPorc !== undefined) fila.HiPorc = roundTo(fila.HiPorc, 3);
  return fila;
}

export function tablaNominal(valores: string[]): {
  filas: FilaFrecuenciaNominal[];
  nValidos: number;
} {
  const nValidos = valores.length;
  const counts = new Map<string, number>();
  for (const v of valores) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }

  const filas: FilaFrecuenciaNominal[] = [...counts.entries()]
    .map(([modalidad, fi]) => {
      const hi = fi / nValidos;
      return redondearFilas({
        modalidad,
        fi,
        hi,
        hiPorc: hi * 100,
      });
    })
    .sort((a, b) => b.fi - a.fi || a.modalidad.localeCompare(b.modalidad, 'es'));

  return { filas, nValidos };
}

export function tablaDiscreta(
  valores: number[],
  opciones?: { redondearModalidad?: boolean },
): {
  filas: FilaFrecuenciaDiscreta[];
  nValidos: number;
} {
  const nValidos = valores.length;
  const redondearModalidad = opciones?.redondearModalidad !== false;
  const counts = new Map<number, number>();
  for (const v of valores) {
    const key = redondearModalidad ? Math.round(Number(v)) : Number(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const sorted = [...counts.entries()].sort((a, b) => a[0] - b[0]);
  let Fi = 0;
  const filas: FilaFrecuenciaDiscreta[] = sorted.map(([modalidad, fi]) => {
    const mod = redondearModalidad ? Math.round(Number(modalidad)) : Number(modalidad);
    Fi += fi;
    const hi = fi / nValidos;
    const Hi = Fi / nValidos;
    return redondearFilas({
      modalidad: mod,
      fi,
      Fi,
      hi,
      Hi,
      hiPorc: hi * 100,
      HiPorc: Hi * 100,
    });
  });

  return { filas, nValidos };
}

export function sturgesMeta(valores: number[], opciones?: { valoresEnteros?: boolean }): SturgesMeta {
  const minRaw = Math.min(...valores);
  const maxRaw = Math.max(...valores);
  const n = valores.length;
  const log10n = Math.log10(n);
  const mDecimal = 1 + 3.322 * log10n;
  const m = Math.max(1, Math.round(mDecimal));
  const pasos: SturgesPasoCalculo[] = [
    {
      magnitud: 'log10(n)',
      expresion: `log10(${n})`,
      valorDecimal: roundTo(log10n, 6),
      reglaRedondeo: '— (sin redondeo en este paso)',
      valorAplicado: roundTo(log10n, 6),
    },
    {
      magnitud: 'm (clases)',
      expresion: `1 + 3,322 × log10(n) = 1 + 3,322 × ${roundTo(log10n, 6)}`,
      valorDecimal: roundTo(mDecimal, 6),
      reglaRedondeo: 'redondeo matemático',
      valorAplicado: m,
    },
  ];

  if (opciones?.valoresEnteros) {
    const min = Math.floor(minRaw);
    const max = Math.ceil(maxRaw);
    pasos.push({
      magnitud: 'min',
      expresion: `min(edad) = ${minRaw}`,
      valorDecimal: minRaw,
      reglaRedondeo: minRaw === min ? 'entero exacto' : 'piso ⌊·⌋',
      valorAplicado: min,
    });
    pasos.push({
      magnitud: 'max',
      expresion: `max(edad) = ${maxRaw}`,
      valorDecimal: maxRaw,
      reglaRedondeo: maxRaw === max ? 'entero exacto' : 'techo ⌈·⌉',
      valorAplicado: max,
    });
    const R = max - min;
    pasos.push({
      magnitud: 'R (rango)',
      expresion: `max − min = ${max} − ${min}`,
      valorDecimal: R,
      reglaRedondeo: 'entero exacto',
      valorAplicado: R,
    });
    const cDecimal = (max - min + 1) / m;
    const C = Math.max(1, Math.ceil(cDecimal));
    pasos.push({
      magnitud: 'C (amplitud)',
      expresion: `(max − min + 1) / m = (${max} − ${min} + 1) / ${m}`,
      valorDecimal: roundTo(cDecimal, 6),
      reglaRedondeo: 'techo ⌈·⌉ (entero ≥ 1; puede ampliar el último intervalo)',
      valorAplicado: C,
    });
    const lsUltimo = min + m * C - 1;
    pasos.push({
      magnitud: 'Ls último',
      expresion: `min + m×C − 1 = ${min} + ${m}×${C} − 1`,
      valorDecimal: lsUltimo,
      reglaRedondeo: lsUltimo >= max ? 'cubre max' : 'ajuste (no debería ocurrir)',
      valorAplicado: Math.max(lsUltimo, max),
    });
    return {
      n,
      R,
      m,
      C,
      min,
      max,
      valoresEnteros: true,
      log10n: roundTo(log10n, 6),
      mDecimal: roundTo(mDecimal, 6),
      CDecimal: roundTo(cDecimal, 6),
      pasos,
    };
  }

  const min = minRaw;
  const max = maxRaw;
  const R = max - min;
  const cDecimal = R / m;
  pasos.push(
    {
      magnitud: 'R (rango)',
      expresion: `max − min = ${roundTo(max, 4)} − ${roundTo(min, 4)}`,
      valorDecimal: roundTo(R, 6),
      reglaRedondeo: 'decimal exacto',
      valorAplicado: roundTo(R, 6),
    },
    {
      magnitud: 'C (amplitud)',
      expresion: `R / m = ${roundTo(R, 6)} / ${m}`,
      valorDecimal: roundTo(cDecimal, 6),
      reglaRedondeo: 'sin redondeo (continua)',
      valorAplicado: roundTo(cDecimal, 6),
    },
  );
  return {
    n,
    R: roundTo(R, 6),
    m,
    C: roundTo(cDecimal, 6),
    min,
    max,
    valoresEnteros: false,
    log10n: roundTo(log10n, 6),
    mDecimal: roundTo(mDecimal, 6),
    CDecimal: roundTo(cDecimal, 6),
    pasos,
  };
}

function asignarClaseEntera(x: number, clases: { Li: number; Ls: number }[]): number {
  const valor = Math.round(x);
  for (let k = 0; k < clases.length; k++) {
    const { Li, Ls } = clases[k]!;
    if (valor >= Li && valor <= Ls) return k;
  }
  return -1;
}

export function tablaContinuaSturges(
  valores: number[],
  opciones?: { valoresEnteros?: boolean },
): {
  filas: FilaFrecuenciaContinua[];
  nValidos: number;
  sturges: SturgesMeta;
} {
  const nValidos = valores.length;
  const enteros = opciones?.valoresEnteros ?? false;
  const sturges = sturgesMeta(valores, { valoresEnteros: enteros });
  const { m, C, min, max } = sturges;

  const clases: { Li: number; Ls: number; Xi: number; fi: number }[] = [];

  if (enteros) {
    const CInt = sturges.C;
    for (let k = 0; k < m; k++) {
      const Li = min + k * CInt;
      const Ls = k === m - 1 ? Math.max(min + (k + 1) * CInt - 1, max) : min + (k + 1) * CInt - 1;
      const Xi = Math.round((Li + Ls) / 2);
      clases.push({ Li, Ls, Xi, fi: 0 });
    }
    for (const x of valores) {
      const idx = asignarClaseEntera(x, clases);
      if (idx === -1) {
        throw new Error(`Edad ${x} fuera de intervalos enteros Sturges`);
      }
      clases[idx]!.fi += 1;
    }
  } else {
    const Li1 = min;
    for (let k = 0; k < m; k++) {
      const Li = Li1 + k * C;
      const Ls = Li + C;
      const Xi = (Li + Ls) / 2;
      clases.push({ Li, Ls, Xi, fi: 0 });
    }
    for (const x of valores) {
      let idx = -1;
      for (let k = 0; k < m; k++) {
        const { Li, Ls } = clases[k]!;
        const ultima = k === m - 1;
        if (ultima) {
          if (x >= Li && x <= Ls) idx = k;
        } else if (x >= Li && x < Ls) {
          idx = k;
        }
      }
      if (idx === -1) {
        if (x === max) idx = m - 1;
        else throw new Error(`Valor ${x} fuera de intervalos Sturges`);
      }
      clases[idx]!.fi += 1;
    }
  }

  let Fi = 0;
  const dec = enteros ? 0 : 2;
  const filas: FilaFrecuenciaContinua[] = clases.map((c, k) => {
    Fi += c.fi;
    const hi = c.fi / nValidos;
    const Hi = Fi / nValidos;
    const ultima = k === m - 1;
    const LiFmt = enteros ? c.Li : roundTo(c.Li, dec);
    const LsFmt = enteros ? c.Ls : roundTo(c.Ls, dec);
    const XiFmt = enteros ? c.Xi : roundTo(c.Xi, 4);
    const etiqueta = enteros
      ? `[${LiFmt} – ${LsFmt}]`
      : ultima
        ? `[${LiFmt} – ${LsFmt}]`
        : `[${LiFmt} – ${LsFmt})`;
    return redondearFilas({
      Li: LiFmt,
      Ls: LsFmt,
      Xi: XiFmt,
      fi: c.fi,
      Fi,
      hi,
      Hi,
      hiPorc: hi * 100,
      HiPorc: Hi * 100,
      etiqueta,
    });
  });

  return { filas, nValidos, sturges };
}

export function resumenNumerico(valores: number[]): ResumenNumerico {
  const n = valores.length;
  if (n === 0) return {};

  const sorted = [...valores].sort((a, b) => a - b);
  const sum = valores.reduce((a, b) => a + b, 0);
  const media = sum / n;

  const mediana =
    n % 2 === 1
      ? sorted[(n - 1) / 2]!
      : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;

  const freq = new Map<number, number>();
  for (const v of valores) {
    freq.set(v, (freq.get(v) ?? 0) + 1);
  }
  const maxF = Math.max(...freq.values());
  const moda = [...freq.entries()].filter(([, f]) => f === maxF).map(([v]) => v);

  const varianza =
    n > 1 ? valores.reduce((acc, x) => acc + (x - media) ** 2, 0) / (n - 1) : 0;
  const desviacionEstandar = Math.sqrt(varianza);
  const coeficienteVariacionPorc =
    media !== 0 ? (desviacionEstandar / media) * 100 : null;

  return {
    media: roundTo(media, 4),
    mediana: roundTo(mediana, 4),
    moda,
    varianza: roundTo(varianza, 4),
    desviacionEstandar: roundTo(desviacionEstandar, 4),
    coeficienteVariacionPorc:
      coeficienteVariacionPorc !== null ? roundTo(coeficienteVariacionPorc, 2) : null,
  };
}

export function resumenModaNominal(valores: string[]): ResumenNumerico {
  const { filas } = tablaNominal(valores);
  if (filas.length === 0) return {};
  const maxFi = filas[0]!.fi;
  const moda = filas.filter((f) => f.fi === maxFi).map((f) => f.modalidad);
  return { moda };
}
