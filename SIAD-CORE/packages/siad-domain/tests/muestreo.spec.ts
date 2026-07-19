import { describe, expect, it } from 'vitest';
import {
  calcularTamanoMuestra,
  calcularZDesdeNivelConfianza,
  seleccionMas,
  tablaContinuaSturges,
} from '../src';

describe('muestreo UNHEVAL defaults', () => {
  it('Z a 95%', () => {
    const { Z, probabilidadZ } = calcularZDesdeNivelConfianza(0.95);
    expect(probabilidadZ).toBeCloseTo(0.975);
    expect(Z).toBeCloseTo(1.96, 2);
  });

  it('n0 y nf para N=1032', () => {
    const r = calcularTamanoMuestra({
      N: 1032,
      nivelConfianza: 0.95,
      errorMaximo: 0.05,
      p: 0.5,
    });
    expect(r.n0).toBeCloseTo(280.147, 2);
    expect(r.nf).toBeCloseTo(220.335, 2);
    expect(r.n).toBe(220);
  });

  it('MAS reproducible', () => {
    const a = seleccionMas(100, 10, 2024);
    const b = seleccionMas(100, 10, 2024);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(10);
  });
});

describe('Sturges ejemplo docente n=20', () => {
  it('m=5 para retenciones', () => {
    const data = [
      100, 200, 150, 160, 179, 130, 135, 150, 155, 158, 180, 190, 170, 175, 120, 115,
      140, 139, 145, 144,
    ];
    const { sturges, filas } = tablaContinuaSturges(data);
    expect(sturges.m).toBe(5);
    expect(filas.reduce((s, f) => s + f.fi, 0)).toBe(20);
    expect(filas.at(-1)!.HiPorc).toBe(100);
  });
});
