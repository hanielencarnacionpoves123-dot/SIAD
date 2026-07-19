export type TipoEstadistico =
  | 'cualitativa_nominal'
  | 'cuantitativa_discreta'
  | 'cuantitativa_continua';

export interface ParametrosMuestreo {
  N: number;
  nivelConfianza: number;
  errorMaximo: number;
  p: number;
  semilla: number;
}

export interface ResultadoTamanoMuestra {
  alpha: number;
  probabilidadZ: number;
  Z: number;
  q: number;
  n0: number;
  nf: number;
  n: number;
}

export interface FilaFrecuenciaNominal {
  modalidad: string;
  fi: number;
  hi: number;
  hiPorc: number;
}

export interface FilaFrecuenciaDiscreta {
  modalidad: number;
  fi: number;
  Fi: number;
  hi: number;
  Hi: number;
  hiPorc: number;
  HiPorc: number;
}

export interface FilaFrecuenciaContinua {
  Li: number;
  Ls: number;
  Xi: number;
  fi: number;
  Fi: number;
  hi: number;
  Hi: number;
  hiPorc: number;
  HiPorc: number;
  etiqueta: string;
}

export interface ResumenNumerico {
  media?: number;
  mediana?: number;
  moda?: (number | string)[];
  varianza?: number;
  desviacionEstandar?: number;
  coeficienteVariacionPorc?: number | null;
}

export interface SturgesPasoCalculo {
  magnitud: string;
  expresion: string;
  valorDecimal: number;
  reglaRedondeo: string;
  valorAplicado: number;
}

export interface SturgesMeta {
  n: number;
  R: number;
  m: number;
  C: number;
  min: number;
  max: number;
  valoresEnteros?: boolean;
  log10n?: number;
  mDecimal?: number;
  CDecimal?: number;
  pasos: SturgesPasoCalculo[];
}
