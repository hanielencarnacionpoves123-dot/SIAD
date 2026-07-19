export type TipoEstadisticoPerfil =
  | 'cualitativa_nominal'
  | 'cuantitativa_discreta'
  | 'cuantitativa_continua';

export interface VariableEstudioPerfil {
  codigo: string;
  etiqueta: string;
  tipoEstadistico: TipoEstadisticoPerfil;
  agrupacionesPermitidas?: ('discreta' | 'continua')[];
  graficos: string[];
}

export interface DatasetPerfil {
  id: string;
  nombre: string;
  archivoReferencia: string;
  unidadAnalisis: string;
  hojaExcel: number;
  filaEncabezado: number;
  columnas: { codigo: string; tipoDato: string }[];
  variablesEstudio: VariableEstudioPerfil[];
  inclusionMultivariable: string[];
}
