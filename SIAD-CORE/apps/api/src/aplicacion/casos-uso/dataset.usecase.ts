import { Injectable } from '@nestjs/common';
import {
  contarValoresDistintos,
  inferirTipoDatoColumna,
  MODULOS_ANALISIS_INFORME,
  sugerirAnalisisColumna,
} from '@siad/domain';
import type { VariableEstudioPerfil } from '../puertos/dataset-perfil';
import { PerfilService } from '../../infraestructura/config/perfil.service';
import { PrismaService } from '../../infraestructura/persistencia/prisma.service';
import {
  leerExcelEgresados,
  validarEncabezadosUnheval,
} from '../dataset/excel-egresados.service';

export interface ColumnaDatasetDto {
  encabezado: string;
  tipoDatoInferido: string;
  valoresDistintos: number;
  nValidos: number;
  enPerfil: boolean;
  codigoVariable?: string;
  etiqueta?: string;
  tipoEstadistico?: string;
  agrupacionesPermitidas?: string[];
  graficosSugeridos: string[];
  analisisDescripcion: string;
  seleccionada: boolean;
  esDerivada: boolean;
}

@Injectable()
export class DatasetUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly perfil: PerfilService,
  ) {}

  modulosInforme() {
    return { modulos: MODULOS_ANALISIS_INFORME };
  }

  async estado() {
    const N = await this.prisma.egresado.count();
    const cfg = await this.ensureConfig();
    const parsed = this.parseVariables(cfg.variablesSeleccionadas);
    const variablesSeleccionadas =
      parsed.length > 0
        ? parsed
        : this.perfil.getPerfil().variablesEstudio.map((v) => v.codigo);
    return {
      poblacionN: N,
      nombreArchivo: cfg.nombreArchivo,
      importadoEn: cfg.importadoEn?.toISOString() ?? null,
      variablesSeleccionadas,
      requiereImportacion: N === 0,
    };
  }

  preview(buffer: Buffer, nombreArchivo: string) {
    const lectura = leerExcelEgresados(buffer);
    const faltantes = validarEncabezadosUnheval(lectura.encabezados);
    const columnas = this.describirColumnas(lectura.filas, lectura.encabezados);
    return {
      nombreArchivo,
      nombreHoja: lectura.nombreHoja,
      N: lectura.filas.length,
      encabezados: lectura.encabezados,
      columnas,
      validoUnheval: faltantes.length === 0,
      columnasFaltantes: faltantes,
      muestraFilas: lectura.filas.slice(0, 3),
    };
  }

  async importar(buffer: Buffer, nombreArchivo: string, variablesSeleccionadas?: string[]) {
    const lectura = leerExcelEgresados(buffer);
    const faltantes = validarEncabezadosUnheval(lectura.encabezados);
    if (faltantes.length > 0) {
      throw new Error(
        `El archivo no tiene el formato UNHEVAL esperado. Faltan columnas: ${faltantes.join(', ')}`,
      );
    }
    if (lectura.filasEgresado.length === 0) {
      throw new Error('El archivo no contiene filas de datos.');
    }

    await this.prisma.muestreoSeleccion.deleteMany();
    await this.prisma.muestreoCorrida.deleteMany();
    await this.prisma.egresado.deleteMany();
    await this.prisma.egresado.createMany({ data: lectura.filasEgresado });

    const perfil = this.perfil.getPerfil();
    const codigosDefault = perfil.variablesEstudio.map((v) => v.codigo);
    const seleccion =
      variablesSeleccionadas && variablesSeleccionadas.length > 0
        ? variablesSeleccionadas.filter((c) => codigosDefault.includes(c))
        : codigosDefault;

    await this.prisma.configuracionSiad.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        nombreArchivo,
        importadoEn: new Date(),
        variablesSeleccionadas: seleccion,
      },
      update: {
        nombreArchivo,
        importadoEn: new Date(),
        variablesSeleccionadas: seleccion,
      },
    });

    const N = await this.prisma.egresado.count();
    return {
      N,
      nombreArchivo,
      variablesSeleccionadas: seleccion,
      columnas: this.describirColumnas(lectura.filas, lectura.encabezados, seleccion),
    };
  }

  /** Borra egresados, muestreos y configuración de archivo (estado inicial). */
  async limpiar() {
    await this.prisma.muestreoSeleccion.deleteMany();
    await this.prisma.muestreoCorrida.deleteMany();
    await this.prisma.egresado.deleteMany();
    await this.prisma.configuracionSiad.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        nombreArchivo: null,
        importadoEn: null,
        variablesSeleccionadas: [],
      },
      update: {
        nombreArchivo: null,
        importadoEn: null,
        variablesSeleccionadas: [],
      },
    });
    const N = await this.prisma.egresado.count();
    return { ok: true as const, N };
  }

  async listarColumnasAnalisis() {
    const N = await this.prisma.egresado.count();
    if (N === 0) {
      return { N: 0, columnas: [] as ColumnaDatasetDto[], variablesPerfil: this.perfil.getPerfil().variablesEstudio };
    }
    const cfg = await this.ensureConfig();
    const seleccion = this.parseVariables(cfg.variablesSeleccionadas);
    const egresados = await this.prisma.egresado.findMany({ take: 2000 });
    const filas = egresados.map((e) => ({
      DEPARTAMENTO: e.departamento,
      PROVINCIA: e.provincia,
      DISTRITO: e.distrito,
      ESCUELA_ACADEMICA: e.escuelaAcademica,
      SEDE: e.sede,
      FECHA_NACIMIENTO: e.fechaNacimiento,
      EDAD: e.edad,
      SEXO: e.sexo,
      ANIO_EGRESO: e.anioEgreso,
      SEMESTRE_EGRESO: e.semestreEgreso,
      PROMEDIO_FINAL: e.promedioFinal,
      ANIO_MATRICULA1: e.anioMatricula1,
      SEMESTRE_MATRICULA1: e.semestreMatricula1,
    }));
    const encabezados = Object.keys(filas[0] ?? {});
    return {
      N,
      nombreArchivo: cfg.nombreArchivo,
      columnas: this.describirColumnas(filas, encabezados, seleccion),
      variablesPerfil: this.perfil.getPerfil().variablesEstudio,
    };
  }

  async guardarVariablesSeleccionadas(codigos: string[]) {
    const perfil = this.perfil.getPerfil();
    const permitidos = new Set(perfil.variablesEstudio.map((v) => v.codigo));
    const seleccion = codigos.filter((c) => permitidos.has(c));
    await this.prisma.configuracionSiad.upsert({
      where: { id: 1 },
      create: { id: 1, variablesSeleccionadas: seleccion },
      update: { variablesSeleccionadas: seleccion },
    });
    return { variablesSeleccionadas: seleccion };
  }

  async getVariablesSeleccionadas(): Promise<string[]> {
    const cfg = await this.ensureConfig();
    const parsed = this.parseVariables(cfg.variablesSeleccionadas);
    if (parsed.length > 0) return parsed;
    return this.perfil.getPerfil().variablesEstudio.map((v) => v.codigo);
  }

  private async ensureConfig() {
    return this.prisma.configuracionSiad.upsert({
      where: { id: 1 },
      create: { id: 1, variablesSeleccionadas: [] },
      update: {},
    });
  }

  private parseVariables(json: unknown): string[] {
    if (Array.isArray(json)) return json.filter((x): x is string => typeof x === 'string');
    return [];
  }

  private describirColumnas(
    filas: Record<string, unknown>[],
    encabezados: string[],
    seleccionadas?: string[],
  ): ColumnaDatasetDto[] {
    const perfil = this.perfil.getPerfil();
    const varsByCodigo = new Map(perfil.variablesEstudio.map((v) => [v.codigo, v]));
    const derivadas = new Set(['CICLOS_CURSADOS', 'ANIOS_ESTUDIO']);
    const seleccionSet = new Set(seleccionadas ?? []);

    const colsExcel = encabezados.map((encabezado) => {
      const valores = filas.map((r) => r[encabezado]);
      const nValidos = valores.filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length;
      const tipoDatoInferido = inferirTipoDatoColumna(valores);
      const valoresDistintos = contarValoresDistintos(valores);
      const sugerido = sugerirAnalisisColumna(tipoDatoInferido, valoresDistintos, nValidos);
      const codigo = encabezado.trim().toUpperCase();
      const varPerfil = varsByCodigo.get(codigo);
      return {
        encabezado,
        tipoDatoInferido,
        valoresDistintos,
        nValidos,
        enPerfil: Boolean(varPerfil),
        codigoVariable: varPerfil?.codigo ?? codigo,
        etiqueta: varPerfil?.etiqueta ?? encabezado,
        tipoEstadistico: varPerfil?.tipoEstadistico ?? sugerido.tipoEstadistico,
        agrupacionesPermitidas: varPerfil?.agrupacionesPermitidas ?? sugerido.agrupacionesPermitidas,
        graficosSugeridos: varPerfil?.graficos ?? sugerido.graficos,
        analisisDescripcion: varPerfil
          ? this.descripcionPerfil(varPerfil)
          : sugerido.descripcion,
        seleccionada: varPerfil ? seleccionSet.has(varPerfil.codigo) || seleccionSet.size === 0 : false,
        esDerivada: false,
      };
    });

    const derivadasCols: ColumnaDatasetDto[] = [];
    for (const codigo of ['CICLOS_CURSADOS', 'ANIOS_ESTUDIO'] as const) {
      const v = varsByCodigo.get(codigo);
      if (!v) continue;
      derivadasCols.push({
        encabezado: '(calculada)',
        tipoDatoInferido: codigo === 'ANIOS_ESTUDIO' ? 'decimal' : 'entero',
        valoresDistintos: 0,
        nValidos: filas.length,
        enPerfil: true,
        codigoVariable: codigo,
        etiqueta: v.etiqueta,
        tipoEstadistico: v.tipoEstadistico,
        agrupacionesPermitidas: v.agrupacionesPermitidas,
        graficosSugeridos: v.graficos,
        analisisDescripcion: this.descripcionPerfil(v),
        seleccionada: seleccionSet.has(codigo) || seleccionSet.size === 0,
        esDerivada: derivadas.has(codigo),
      });
    }

    return [...colsExcel, ...derivadasCols];
  }

  private descripcionPerfil(v: VariableEstudioPerfil): string {
    const graf = v.graficos.join(', ');
    if (v.tipoEstadistico === 'cualitativa_nominal') {
      return `Variable nominal del perfil UNHEVAL · gráficos: ${graf}.`;
    }
    if (v.tipoEstadistico === 'cuantitativa_continua') {
      return `Variable continua (Sturges) · ${graf}.`;
    }
    if (v.agrupacionesPermitidas?.length) {
      return `Discreta o continua (Sturges) · gráficos: ${graf}.`;
    }
    return `Variable discreta · gráficos: ${graf}.`;
  }
}
