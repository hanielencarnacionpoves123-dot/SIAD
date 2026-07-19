import { Module } from '@nestjs/common';
import { MuestreoUseCase } from './aplicacion/casos-uso/muestreo.usecase';
import { DatasetUseCase } from './aplicacion/casos-uso/dataset.usecase';
import { SaludUseCase } from './aplicacion/casos-uso/salud.usecase';
import { PerfilService } from './infraestructura/config/perfil.service';
import { DatasetController } from './infraestructura/controladores/dataset.controller';
import { EstadisticaController } from './infraestructura/controladores/estadistica.controller';
import { PrismaService } from './infraestructura/persistencia/prisma.service';

@Module({
  controllers: [EstadisticaController, DatasetController],
  providers: [PrismaService, PerfilService, MuestreoUseCase, DatasetUseCase, SaludUseCase],
})
export class AppModule {}
