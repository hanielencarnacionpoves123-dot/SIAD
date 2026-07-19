import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MODULOS_ANALISIS_INFORME } from '@siad/domain';
import { DatasetUseCase } from '../../aplicacion/casos-uso/dataset.usecase';

@Controller()
export class DatasetController {
  constructor(private readonly dataset: DatasetUseCase) {}

  @Get('analisis/modulos-codigo')
  @ApiTags('Sistema')
  @ApiOperation({
    summary: 'Componentes del pipeline de análisis (documentación del sistema)',
  })
  modulosCodigo() {
    return { modulos: MODULOS_ANALISIS_INFORME };
  }

  @Get('datasets/estado')
  @ApiTags('Dataset')
  @ApiOperation({ summary: 'Estado del dataset cargado (N, archivo, variables seleccionadas)' })
  estado() {
    return this.dataset.estado();
  }

  @Get('datasets/columnas')
  @ApiTags('Dataset')
  @ApiOperation({ summary: 'Encabezados, tipo inferido y análisis disponible por columna' })
  columnas() {
    return this.dataset.listarColumnasAnalisis();
  }

  @Post('datasets/preview')
  @ApiTags('Dataset')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Sube Excel y devuelve encabezados + inferencia sin guardar en BD' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { archivo: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(FileInterceptor('archivo', { limits: { fileSize: 15 * 1024 * 1024 } }))
  preview(@UploadedFile() file?: { buffer: Buffer; originalname?: string }) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Envíe el campo multipart "archivo" (.xlsx).');
    }
    return this.dataset.preview(file.buffer, file.originalname ?? 'datos.xlsx');
  }

  @Post('datasets/limpiar')
  @ApiTags('Dataset')
  @ApiOperation({
    summary: 'Elimina egresados, muestreos y referencia al archivo (empezar de cero)',
  })
  limpiar() {
    return this.dataset.limpiar();
  }

  @Post('datasets/importar')
  @ApiTags('Dataset')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Importa Excel UNHEVAL a PostgreSQL y define variables para análisis' })
  @UseInterceptors(FileInterceptor('archivo', { limits: { fileSize: 15 * 1024 * 1024 } }))
  async importar(
    @UploadedFile() file?: { buffer: Buffer; originalname?: string },
    @Body('variables') variablesJson?: string,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Envíe el campo multipart "archivo" (.xlsx).');
    }
    let variables: string[] | undefined;
    if (variablesJson) {
      try {
        const parsed = JSON.parse(variablesJson) as unknown;
        if (Array.isArray(parsed)) variables = parsed.filter((x) => typeof x === 'string');
      } catch {
        throw new BadRequestException('Campo "variables" debe ser JSON array de códigos.');
      }
    }
    try {
      return await this.dataset.importar(file.buffer, file.originalname ?? 'datos.xlsx', variables);
    } catch (e) {
      throw new BadRequestException(e instanceof Error ? e.message : 'Error al importar');
    }
  }

  @Put('analisis/variables')
  @ApiTags('Análisis')
  @ApiOperation({ summary: 'Variables del perfil que se incluirán en reporte/resumen' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { codigos: { type: 'array', items: { type: 'string' } } },
    },
  })
  guardarVariables(@Body() body: { codigos?: string[] }) {
    const codigos = body.codigos ?? [];
    return this.dataset.guardarVariablesSeleccionadas(codigos);
  }
}
