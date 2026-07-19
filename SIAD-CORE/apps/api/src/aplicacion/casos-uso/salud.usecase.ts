import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma.service';

@Injectable()
export class SaludUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async pingApi() {
    return { status: 'ok', service: 'siad-api', timestamp: new Date().toISOString() };
  }

  async pingDatabase() {
    const started = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1 AS ok`;
      const egresados = await this.prisma.egresado.count();
      return {
        status: 'ok',
        database: 'connected',
        provider: 'postgresql',
        latencyMs: Date.now() - started,
        egresados,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      return {
        status: 'error',
        database: 'disconnected',
        latencyMs: Date.now() - started,
        message,
      };
    }
  }
}
