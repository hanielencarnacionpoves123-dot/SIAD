import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  calcularTamanoMuestra,
  seleccionMas,
} from '@siad/domain';
import type { TipoEstadisticoPerfil } from '../puertos/dataset-perfil';
import { construirReporteVariable } from '../analisis/construir-reporte-variable';
import { generarDocxReporte } from '../analisis/generar-docx-reporte';
import { generarPdfReporte } from '../analisis/generar-pdf-reporte';
import { generarLatexInforme } from '../analisis/generar-latex-informe';
import { imagenesGraficosReporte } from '../analisis/graficos-export-imagen';
import { PerfilService } from '../../infraestructura/config/perfil.service';
import { PrismaService } from '../../infraestructura/persistencia/prisma.service';

export interface CalcularMuestreoInput {
  nivelConfianza?: number;
  errorMaximo?: number;
  p?: number;
  semilla?: number;
}

@Injectable()
export class MuestreoUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly perfilService: PerfilService,
  ) {}

  async poblacionResumen() {
    const perfil = this.perfilService.getPerfil();
    const N = await this.prisma.egresado.count();
    const cfg = await this.prisma.configuracionSiad.findUnique({ where: { id: 1 } });
    return {
      poblacion: {
        N,
        fuente: cfg?.nombreArchivo ?? perfil.archivoReferencia,
        datasetId: perfil.id,
        nombre: perfil.nombre,
        importadoEn: cfg?.importadoEn?.toISOString() ?? null,
      },
      variablesDisponibles: perfil.variablesEstudio.map((v) => ({
        codigo: v.codigo,
        tipo: v.tipoEstadistico,
        etiqueta: v.etiqueta,
      })),
    };
  }

  async calcular(input: CalcularMuestreoInput = {}) {
    const N = await this.prisma.egresado.count();
    if (N === 0) {
      throw new BadRequestException(
        'No hay egresados importados. Suba el Excel UNHEVAL en Dataset → Importar.',
      );
    }

    const nivelConfianza = input.nivelConfianza ?? 0.95;
    const errorMaximo = input.errorMaximo ?? 0.05;
    const p = input.p ?? 0.5;
    const semilla = input.semilla ?? 2024;

    const tam = calcularTamanoMuestra({ N, nivelConfianza, errorMaximo, p });
    const posiciones = seleccionMas(N, tam.n, semilla);
    const egresadosOrdenados = await this.prisma.egresado.findMany({
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    if (egresadosOrdenados.length !== N) {
      throw new BadRequestException(
        `Inconsistencia: N=${N} pero hay ${egresadosOrdenados.length} registros en egresados.`,
      );
    }
    const ids = posiciones.map((pos) => egresadosOrdenados[pos - 1]!.id);

    await this.prisma.muestreoCorrida.updateMany({ data: { activo: false } });

    const corrida = await this.prisma.muestreoCorrida.create({
      data: {
        activo: true,
        N,
        nivelConfianza,
        errorMaximo: errorMaximo,
        p,
        q: tam.q,
        alpha: tam.alpha,
        probabilidadZ: tam.probabilidadZ,
        z: tam.Z,
        n0: tam.n0,
        nf: tam.nf,
        n: tam.n,
        semilla,
        selecciones: {
          create: ids.map((egresadoId) => ({ egresadoId })),
        },
      },
    });

    return {
      parametros: {
        N,
        nivelConfianza,
        alpha: tam.alpha,
        probabilidadZ: tam.probabilidadZ,
        Z: tam.Z,
        p,
        q: tam.q,
        errorMaximo,
        n0: tam.n0,
        nf: tam.nf,
        n: tam.n,
        semilla,
        metodo: 'MAS_sin_reemplazo',
      },
      muestreoId: corrida.id,
      idsSeleccionados: ids,
    };
  }

  async activo() {
    const corrida = await this.prisma.muestreoCorrida.findFirst({
      where: { activo: true },
      orderBy: { creadoEn: 'desc' },
    });
    if (!corrida) {
      throw new NotFoundException('No hay muestra activa');
    }
    return this.mapCorrida(corrida);
  }

  async datos(page = 1, pageSize = 50) {
    const corrida = await this.getCorridaActiva();
    const skip = (page - 1) * pageSize;
    const selecciones = await this.prisma.muestreoSeleccion.findMany({
      where: { muestreoId: corrida.id },
      include: { egresado: true },
      skip,
      take: pageSize,
      orderBy: { egresadoId: 'asc' },
    });
    const total = await this.prisma.muestreoSeleccion.count({
      where: { muestreoId: corrida.id },
    });

    return {
      muestreoId: corrida.id,
      n: corrida.n,
      total,
      page,
      pageSize,
      registros: selecciones.map((s) => ({
        id: s.egresado.id,
        escuelaAcademica: s.egresado.escuelaAcademica,
        edad: s.egresado.edad,
        promedioFinal: s.egresado.promedioFinal,
      })),
    };
  }

  async reporteVariable(codigo: string, agrupacion?: 'discreta' | 'continua') {
    const variable = this.perfilService.getVariable(codigo);
    if (!variable) {
      throw new BadRequestException(`Variable no soportada: ${codigo}`);
    }
    const corrida = await this.getCorridaActiva();
    const egresados = await this.getEgresadosMuestra(corrida.id);
    const modo = this.resolverAgrupacion(variable, agrupacion);
    return this.buildReporte(
      variable.codigo,
      variable.etiqueta,
      variable.tipoEstadistico,
      egresados,
      corrida.id,
      modo,
      variable.agrupacionesPermitidas,
    );
  }

  async reporteResumen(
    agrupacionEdad: 'discreta' | 'continua' = 'discreta',
    agrupacionAnios: 'discreta' | 'continua' = 'continua',
  ) {
    const corrida = await this.getCorridaActiva();
    const perfil = this.perfilService.getPerfil();
    const egresados = await this.getEgresadosMuestra(corrida.id);
    const codigosActivos = await this.getVariablesSeleccionadas();
    const activos = new Set(codigosActivos);
    const variables = perfil.variablesEstudio
      .filter((v) => activos.has(v.codigo))
      .map((v) => {
      let solicitada: 'discreta' | 'continua' | undefined;
      if (v.codigo === 'EDAD') solicitada = agrupacionEdad;
      else if (v.codigo === 'ANIOS_ESTUDIO') solicitada = agrupacionAnios;
      const modo = this.resolverAgrupacion(v, solicitada);
      return this.buildReporte(
        v.codigo,
        v.etiqueta,
        v.tipoEstadistico,
        egresados,
        corrida.id,
        modo,
        v.agrupacionesPermitidas,
      );
    });
    return {
      muestreoId: corrida.id,
      parametrosMuestreo: this.parametrosFromCorrida(corrida),
      variables,
    };
  }

  async exportarReporteWord(
    agrupacionEdad: 'discreta' | 'continua' = 'discreta',
    agrupacionAnios: 'discreta' | 'continua' = 'continua',
  ): Promise<Buffer> {
    const reporte = await this.reporteResumen(agrupacionEdad, agrupacionAnios);
    const graficos = await imagenesGraficosReporte(reporte.variables);
    try {
      return await generarDocxReporte(reporte, graficos);
    } catch {
      return generarDocxReporte(reporte, graficos, { incluirGraficos: false });
    }
  }

  async exportarReportePdf(
    agrupacionEdad: 'discreta' | 'continua' = 'discreta',
    agrupacionAnios: 'discreta' | 'continua' = 'continua',
  ): Promise<Buffer> {
    const reporte = await this.reporteResumen(agrupacionEdad, agrupacionAnios);
    const graficos = await imagenesGraficosReporte(reporte.variables);
    return generarPdfReporte(reporte, graficos);
  }

  async exportarReporteLatex(
    agrupacionEdad: 'discreta' | 'continua' = 'discreta',
    agrupacionAnios: 'discreta' | 'continua' = 'continua',
  ): Promise<Buffer> {
    const reporte = await this.reporteResumen(agrupacionEdad, agrupacionAnios);
    return generarLatexInforme(reporte);
  }

  private async getVariablesSeleccionadas(): Promise<string[]> {
    const cfg = await this.prisma.configuracionSiad.findUnique({ where: { id: 1 } });
    const json = cfg?.variablesSeleccionadas;
    if (Array.isArray(json) && json.length > 0) {
      return json.filter((x): x is string => typeof x === 'string');
    }
    return this.perfilService.getPerfil().variablesEstudio.map((v) => v.codigo);
  }

  private async getCorridaActiva() {
    const corrida = await this.prisma.muestreoCorrida.findFirst({
      where: { activo: true },
      orderBy: { creadoEn: 'desc' },
    });
    if (!corrida) {
      throw new NotFoundException('No hay muestra activa');
    }
    return corrida;
  }

  private async getEgresadosMuestra(muestreoId: string) {
    const rows = await this.prisma.muestreoSeleccion.findMany({
      where: { muestreoId },
      include: { egresado: true },
    });
    return rows.map((r) => r.egresado);
  }

  private mapCorrida(corrida: {
    id: string;
    N: number;
    nivelConfianza: number;
    errorMaximo: number;
    p: number;
    q: number;
    alpha: number;
    probabilidadZ: number;
    z: number;
    n0: number;
    nf: number;
    n: number;
    semilla: number;
    creadoEn: Date;
  }) {
    return {
      muestreoId: corrida.id,
      fecha: corrida.creadoEn.toISOString(),
      parametros: this.parametrosFromCorrida(corrida),
    };
  }

  private parametrosFromCorrida(corrida: {
    N: number;
    nivelConfianza: number;
    errorMaximo: number;
    p: number;
    q: number;
    alpha: number;
    probabilidadZ: number;
    z: number;
    n0: number;
    nf: number;
    n: number;
    semilla: number;
  }) {
    return {
      N: corrida.N,
      nivelConfianza: corrida.nivelConfianza,
      alpha: corrida.alpha,
      probabilidadZ: corrida.probabilidadZ,
      Z: corrida.z,
      p: corrida.p,
      q: corrida.q,
      errorMaximo: corrida.errorMaximo,
      n0: corrida.n0,
      nf: corrida.nf,
      n: corrida.n,
      semilla: corrida.semilla,
      metodo: 'MAS_sin_reemplazo',
    };
  }

  private resolverAgrupacion(
    variable: {
      codigo: string;
      tipoEstadistico: string;
      agrupacionesPermitidas?: ('discreta' | 'continua')[];
    },
    solicitada?: 'discreta' | 'continua',
  ): 'nominal' | 'discreta' | 'continua' {
    if (variable.tipoEstadistico === 'cualitativa_nominal') return 'nominal';
    if (variable.tipoEstadistico === 'cuantitativa_continua') return 'continua';

    const permitidas = variable.agrupacionesPermitidas ?? ['discreta'];
    if (solicitada && permitidas.includes(solicitada)) return solicitada;
    if (solicitada && !permitidas.includes(solicitada)) {
      throw new BadRequestException(
        `Agrupación "${solicitada}" no permitida para ${variable.codigo}. Use: ${permitidas.join(', ')}`,
      );
    }
    return permitidas[0] ?? 'discreta';
  }

  private buildReporte(
    codigo: string,
    etiqueta: string,
    tipoPerfil: TipoEstadisticoPerfil | string,
    egresados: {
      distrito: string | null;
      sexo: string | null;
      semestreEgreso: number | null;
      anioMatricula1: number | null;
      semestreMatricula1: number | null;
      anioEgreso: number | null;
      escuelaAcademica: string | null;
      edad: number | null;
      promedioFinal: number | null;
    }[],
    muestreoId: string,
    agrupacion: 'nominal' | 'discreta' | 'continua',
    agrupacionesPermitidas?: ('discreta' | 'continua')[],
  ) {
    return construirReporteVariable({
      codigo,
      etiqueta,
      tipoPerfil: String(tipoPerfil),
      egresados,
      muestreoId,
      agrupacion,
      agrupacionesPermitidas,
    });
  }
}
