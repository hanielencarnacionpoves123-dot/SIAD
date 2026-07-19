import { inverseNormalCdf, roundTo } from './math';
import type { ParametrosMuestreo, ResultadoTamanoMuestra } from './types';

export function calcularZDesdeNivelConfianza(nivelConfianza: number): {
  alpha: number;
  probabilidadZ: number;
  Z: number;
} {
  const alpha = 1 - nivelConfianza;
  const probabilidadZ = 1 - alpha / 2;
  const Z = roundTo(inverseNormalCdf(probabilidadZ), 2);
  return { alpha, probabilidadZ, Z };
}

export function calcularTamanoMuestra(
  params: Pick<ParametrosMuestreo, 'N' | 'nivelConfianza' | 'errorMaximo' | 'p'>,
  ZOverride?: number,
): ResultadoTamanoMuestra {
  const { N, nivelConfianza, errorMaximo, p } = params;
  if (N < 1) throw new Error('N debe ser >= 1');
  if (errorMaximo <= 0 || errorMaximo >= 1) throw new Error('errorMaximo inválido');
  if (p <= 0 || p >= 1) throw new Error('p debe estar en (0, 1)');

  const { alpha, probabilidadZ, Z: zCalc } = calcularZDesdeNivelConfianza(nivelConfianza);
  const Z = ZOverride ?? zCalc;
  const q = 1 - p;
  const e = errorMaximo;

  const numerador = Z ** 2 * p * q * N;
  const denominador = e ** 2 * (N - 1) + Z ** 2 * p * q;
  const n0 = numerador / denominador;
  const nf = n0 / (1 + n0 / N);
  let n = Math.round(nf);

  if (n < 1) n = 1;
  if (n > N) {
    throw new Error(`n calculado (${n}) excede N (${N})`);
  }

  return { alpha, probabilidadZ, Z, q, n0, nf, n };
}

/** PRNG determinista (Mulberry32) para M.A.S. reproducible. */
export function createSeededRandom(semilla: number): () => number {
  let t = semilla >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** M.A.S. sin reemplazo sobre ids 1..N */
export function seleccionMas(N: number, n: number, semilla: number): number[] {
  if (n < 1 || n > N) {
    throw new Error('n inválido para seleccionMas');
  }
  const random = createSeededRandom(semilla);
  const ids = Array.from({ length: N }, (_, i) => i + 1);

  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }

  return ids.slice(0, n).sort((a, b) => a - b);
}
