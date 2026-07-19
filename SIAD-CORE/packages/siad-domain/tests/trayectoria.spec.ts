import { describe, expect, it } from 'vitest';
import { calcularAniosEstudioDesdeCiclos, calcularCiclosCursados } from '../src/trayectoria';

describe('trayectoria académica', () => {
  it('11 ciclos = 5.5 años', () => {
    expect(calcularCiclosCursados({
      anioMatricula1: 2014,
      semestreMatricula1: 1,
      anioEgreso: 2019,
      semestreEgreso: 1,
    })).toBe(11);
    expect(calcularAniosEstudioDesdeCiclos(11)).toBe(5.5);
  });
});
