export type CategoriaModulo =
  | 'importacion'
  | 'inferencia'
  | 'tablas'
  | 'derivadas'
  | 'muestreo'
  | 'reporte'
  | 'visualizacion';

export interface ModuloInforme {
  id: string;
  titulo: string;
  ruta: string;
  responsabilidad: string;
  funcionesClave?: string[];
  categoria: CategoriaModulo;
  orden: number;
}

export const ETIQUETAS_CATEGORIA: Record<CategoriaModulo, string> = {
  importacion: 'Carga de datos',
  inferencia: 'Detección de columnas',
  tablas: 'Tablas de frecuencia',
  derivadas: 'Variables calculadas',
  muestreo: 'Muestreo (M.A.S.)',
  reporte: 'Armado del reporte',
  visualizacion: 'Gráficos y tablas en pantalla',
};

export const MODULOS_ANALISIS_INFORME: ModuloInforme[] = [
  {
    id: 'excel-import',
    titulo: 'Lectura del archivo Excel',
    ruta: 'apps/api/src/aplicacion/dataset/excel-egresados.service.ts',
    responsabilidad: 'Lee la primera hoja, encabezados y filas listas para importar.',
    funcionesClave: ['leerExcelEgresados', 'mapearFilaEgresado'],
    categoria: 'importacion',
    orden: 1,
  },
  {
    id: 'inferir-columna',
    titulo: 'Tipo de dato por columna',
    ruta: 'packages/siad-domain/src/analisis/inferir-columna.ts',
    responsabilidad: 'Detecta texto, entero, decimal o fecha y sugiere tablas y gráficos.',
    funcionesClave: ['inferirTipoDatoColumna', 'sugerirAnalisisColumna'],
    categoria: 'inferencia',
    orden: 2,
  },
  {
    id: 'tabla-nominal',
    titulo: 'Análisis nominal (cualitativo)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    responsabilidad: 'f_i, h_i, h_i % por modalidad; moda.',
    funcionesClave: ['tablaNominal', 'resumenModaNominal'],
    categoria: 'tablas',
    orden: 10,
  },
  {
    id: 'tabla-discreta',
    titulo: 'Análisis discreto (valores exactos)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    responsabilidad: 'Frecuencias por valor y ojiva con F_i acumulada.',
    funcionesClave: ['tablaDiscreta', 'resumenNumerico'],
    categoria: 'tablas',
    orden: 11,
  },
  {
    id: 'tabla-sturges',
    titulo: 'Análisis continuo (Sturges)',
    ruta: 'packages/siad-domain/src/frecuencias.ts',
    responsabilidad: 'Intervalos [Li, Ls), marcas Xi e histograma.',
    funcionesClave: ['sturgesMeta', 'tablaContinuaSturges'],
    categoria: 'tablas',
    orden: 12,
  },
  {
    id: 'variables-egresado',
    titulo: 'Preparación de variables',
    ruta: 'packages/siad-domain/src/variables-egresado.ts',
    responsabilidad: 'Toma cada columna del dataset y arma los valores para estadística.',
    funcionesClave: ['valorVariableEgresado', 'extraerValoresVariable'],
    categoria: 'derivadas',
    orden: 20,
  },
  {
    id: 'trayectoria',
    titulo: 'Ciclos y años de estudio',
    ruta: 'packages/siad-domain/src/trayectoria.ts',
    responsabilidad: 'Calcula semestres cursados y años = ciclos ÷ 2.',
    funcionesClave: ['calcularCiclosCursados', 'calcularAniosEstudioDesdeCiclos'],
    categoria: 'derivadas',
    orden: 21,
  },
  {
    id: 'muestreo',
    titulo: 'Tamaño y selección de muestra',
    ruta: 'packages/siad-domain/src/muestreo.ts',
    responsabilidad: 'n₀, n_f, n y M.A.S. sin reemplazo con semilla fija.',
    funcionesClave: ['calcularTamanoMuestra', 'seleccionMas'],
    categoria: 'muestreo',
    orden: 30,
  },
  {
    id: 'construir-reporte',
    titulo: 'Reporte por variable',
    ruta: 'apps/api/src/aplicacion/analisis/construir-reporte-variable.ts',
    responsabilidad: 'Combina tablas, medidas y datos para cada gráfico.',
    funcionesClave: ['construirReporteVariable'],
    categoria: 'reporte',
    orden: 40,
  },
  {
    id: 'graficos-ui',
    titulo: 'Gráficos interactivos',
    ruta: 'SIAD-FRONTEND/src/features/analisis/VariableReporte.tsx',
    responsabilidad: 'Barras, pastel, histograma y ojiva sobre la muestra.',
    funcionesClave: ['VariableReporte'],
    categoria: 'visualizacion',
    orden: 50,
  },
  {
    id: 'tabla-ui',
    titulo: 'Tabla de frecuencias en pantalla',
    ruta: 'SIAD-FRONTEND/src/features/analisis/TablaFrecuencias.tsx',
    responsabilidad: 'Muestra f_i, h_i y columnas del análisis.',
    funcionesClave: ['TablaFrecuencias'],
    categoria: 'visualizacion',
    orden: 51,
  },
];

export const ORDEN_CATEGORIAS: CategoriaModulo[] = [
  'importacion',
  'inferencia',
  'tablas',
  'derivadas',
  'muestreo',
  'reporte',
  'visualizacion',
];
