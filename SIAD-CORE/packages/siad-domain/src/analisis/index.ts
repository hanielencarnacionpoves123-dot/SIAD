/** Motor de análisis descriptivo (tablas). Reexporta el núcleo estadístico. */
export {
  tablaNominal,
  tablaDiscreta,
  tablaContinuaSturges,
  sturgesMeta,
  resumenNumerico,
  resumenModaNominal,
} from '../frecuencias';

export {
  inferirTipoDatoColumna,
  sugerirAnalisisColumna,
  contarValoresDistintos,
  type TipoDatoInferido,
  type AnalisisColumnaSugerido,
} from './inferir-columna';

export {
  MODULOS_ANALISIS_INFORME,
  ETIQUETAS_CATEGORIA,
  ORDEN_CATEGORIAS,
  type ModuloInforme,
} from './modulos-informe';
