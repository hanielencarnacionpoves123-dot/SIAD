import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { DatasetPerfil } from '../../aplicacion/puertos/dataset-perfil';

@Injectable()
export class PerfilService {
  private readonly perfil: DatasetPerfil;

  constructor() {
    const path =
      process.env.SIAD_PROFILE_PATH ??
      join(process.cwd(), '..', '..', 'config', 'perfil-unheval.json');
    this.perfil = JSON.parse(readFileSync(path, 'utf-8')) as DatasetPerfil;
  }

  getPerfil(): DatasetPerfil {
    return this.perfil;
  }

  getVariable(codigo: string) {
    return this.perfil.variablesEstudio.find((v) => v.codigo === codigo);
  }
}
