
import { describe, expect, it } from 'vitest';
import { tablaContinuaSturges } from '../src/frecuencias';

describe('Sturges enteros (edad)', () => {
  it('límites Li/Ls enteros y último Ls >= edad máxima', () => {
    const edades = Array.from({ length: 50 }, (_, i) => 20 + (i % 40));
    edades.push(71);
    const { filas, sturges } = tablaContinuaSturges(edades, { valoresEnteros: true });
    expect(sturges.valoresEnteros).toBe(true);
    expect(Number.isInteger(sturges.C)).toBe(true);
    const ultima = filas[filas.length - 1]!;
    expect(ultima.Ls).toBeGreaterThanOrEqual(71);
    for (const f of filas) {
      expect(Number.isInteger(f.Li)).toBe(true);
      expect(Number.isInteger(f.Ls)).toBe(true);
      expect(Number.isInteger(f.Xi)).toBe(true);
    }
    expect(filas.reduce((s, f) => s + f.fi, 0)).toBe(edades.length);
  });
});
