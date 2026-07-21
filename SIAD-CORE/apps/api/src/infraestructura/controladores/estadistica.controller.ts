import { Body, Controller, Get, Param, Post, Query, StreamableFile } from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { MuestreoUseCase } from '../../aplicacion/casos-uso/muestreo.usecase';
import { SaludUseCase } from '../../aplicacion/casos-uso/salud.usecase';
import { CalcularMuestreoDto } from './dto/calcular-muestreo.dto';

function nombreArchivoInforme(ext: 'docx' | 'pdf' | 'tex'): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return `SIAD-informe-${stamp}.${ext}`;
}

@Controller()
export class EstadisticaController {
  constructor(
    private readonly muestreo: MuestreoUseCase,
    private readonly salud: SaludUseCase,
  ) {}

  @Get('poblacion/resumen')
  @ApiTags('Población')
  @ApiOperation({ summary: 'Resumen de la población N y variables del perfil UNHEVAL' })
  poblacionResumen() {
    return this.muestreo.poblacionResumen();
  }

  @Post('muestreo/calcular')
  @ApiTags('Muestreo')
  @ApiOperation({
    summary: 'Calcula n (n₀, n_f), selecciona M.A.S. y deja la corrida como muestra activa',
  })
  @ApiBody({ type: CalcularMuestreoDto, required: false })
  calcular(@Body() body: CalcularMuestreoDto = {}) {
    return this.muestreo.calcular(body);
  }

  @Get('muestreo/activo')
  @ApiTags('Muestreo')
  @ApiOperation({ summary: 'Parámetros de la corrida de muestreo activa' })
  activo() {
    return this.muestreo.activo();
  }

  @Get('muestreo/datos')
  @ApiTags('Muestreo')
  @ApiOperation({ summary: 'Registros de la muestra activa (paginado)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 50 })
  datos(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.muestreo.datos(
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 50,
    );
  }

  @Get('reporte/variable/:codigo')
  @ApiTags('Reportes')
  @ApiOperation({ summary: 'Tabla de frecuencias, gráficos y medidas de una variable' })
  @ApiParam({
    name: 'codigo',
    description:
      'Código de variable del perfil UNHEVAL (p. ej. DISTRITO, SEXO, ESCUELA_ACADEMICA, SEMESTRE_EGRESO, ANIO_MATRICULA1, CICLOS_CURSADOS, ANIOS_ESTUDIO, EDAD, PROMEDIO_FINAL)',
  })
  @ApiQuery({
    name: 'agrupacion',
    required: false,
    enum: ['discreta', 'continua'],
    description:
      'EDAD y ANIOS_ESTUDIO: valor exacto (discreta) o Sturges (continua). PROMEDIO_FINAL: siempre continua.',
  })
  reporteVariable(
    @Param('codigo') codigo: string,
    @Query('agrupacion') agrupacion?: 'discreta' | 'continua',
  ) {
    return this.muestreo.reporteVariable(codigo, agrupacion);
  }

  @Get('reporte/resumen')
  @ApiTags('Reportes')
  @ApiOperation({ summary: 'Todas las variables de estudio del perfil en un solo payload' })
  @ApiQuery({
    name: 'agrupacionEdad',
    required: false,
    enum: ['discreta', 'continua'],
  })
  @ApiQuery({
    name: 'agrupacionAnios',
    required: false,
    enum: ['discreta', 'continua'],
    description: 'Años de estudio: valor exacto (5,5; 6; …) o rangos Sturges',
  })
  reporteResumen(
    @Query('agrupacionEdad') agrupacionEdad?: 'discreta' | 'continua',
    @Query('agrupacionAnios') agrupacionAnios?: 'discreta' | 'continua',
  ) {
    return this.muestreo.reporteResumen(
      agrupacionEdad ?? 'discreta',
      agrupacionAnios ?? 'continua',
    );
  }

  @Get('reporte/exportar/word')
  @ApiTags('Reportes')
  @ApiOperation({
    summary: 'Descarga informe completo en Microsoft Word (.docx)',
    description:
      'Incluye parámetros de muestreo, medidas de resumen y tablas de frecuencias de todas las variables seleccionadas.',
  })
  @ApiQuery({ name: 'agrupacionEdad', required: false, enum: ['discreta', 'continua'] })
  @ApiQuery({ name: 'agrupacionAnios', required: false, enum: ['discreta', 'continua'] })
  async exportarReporteWord(
    @Query('agrupacionEdad') agrupacionEdad?: 'discreta' | 'continua',
    @Query('agrupacionAnios') agrupacionAnios?: 'discreta' | 'continua',
  ) {
    const buffer = await this.muestreo.exportarReporteWord(
      agrupacionEdad ?? 'discreta',
      agrupacionAnios ?? 'continua',
    );
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      disposition: `attachment; filename="${nombreArchivoInforme('docx')}"`,
    });
  }

  @Get('reporte/exportar/pdf')
  @ApiTags('Reportes')
  @ApiOperation({
    summary: 'Descarga informe completo en PDF',
    description: 'Tablas con estilo, gráficos a color y parámetros de muestreo.',
  })
  @ApiQuery({ name: 'agrupacionEdad', required: false, enum: ['discreta', 'continua'] })
  @ApiQuery({ name: 'agrupacionAnios', required: false, enum: ['discreta', 'continua'] })
  async exportarReportePdf(
    @Query('agrupacionEdad') agrupacionEdad?: 'discreta' | 'continua',
    @Query('agrupacionAnios') agrupacionAnios?: 'discreta' | 'continua',
  ) {
    const buffer = await this.muestreo.exportarReportePdf(
      agrupacionEdad ?? 'discreta',
      agrupacionAnios ?? 'continua',
    );
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${nombreArchivoInforme('pdf')}"`,
    });
  }

  @Get('reporte/exportar/latex')
  @ApiTags('Reportes')
  @ApiOperation({
    summary: 'Descarga informe técnico en LaTeX (.tex)',
    description:
      'Incluye arquitectura SIAD, muestreo, tablas de frecuencia, interpretación y anexo con fragmentos de código. Compile con pdflatex.',
  })
  @ApiQuery({ name: 'agrupacionEdad', required: false, enum: ['discreta', 'continua'] })
  @ApiQuery({ name: 'agrupacionAnios', required: false, enum: ['discreta', 'continua'] })
  async exportarReporteLatex(
    @Query('agrupacionEdad') agrupacionEdad?: 'discreta' | 'continua',
    @Query('agrupacionAnios') agrupacionAnios?: 'discreta' | 'continua',
  ) {
    const buffer = await this.muestreo.exportarReporteLatex(
      agrupacionEdad ?? 'discreta',
      agrupacionAnios ?? 'continua',
    );
    return new StreamableFile(buffer, {
      type: 'application/x-tex',
      disposition: `attachment; filename="${nombreArchivoInforme('tex')}"`,
    });
  }

  @Get('health')
  @ApiTags('Salud')
  @ApiOperation({ summary: 'Estado de la API' })
  health() {
    return this.salud.pingApi();
  }

  @Get('health/db')
  @ApiTags('Salud')
  @ApiOperation({ summary: 'Prueba de conexión a PostgreSQL (Supabase)' })
  async healthDb() {
    return this.salud.pingDatabase();
  }
}
