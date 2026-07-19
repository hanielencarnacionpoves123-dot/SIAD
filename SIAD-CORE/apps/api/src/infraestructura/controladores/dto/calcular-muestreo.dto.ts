import { ApiPropertyOptional } from '@nestjs/swagger';

export class CalcularMuestreoDto {
  @ApiPropertyOptional({ example: 0.95, description: 'Nivel de confianza (1 − α)' })
  nivelConfianza?: number;

  @ApiPropertyOptional({ example: 0.05, description: 'Error máximo admisible (e)' })
  errorMaximo?: number;

  @ApiPropertyOptional({ example: 0.5, description: 'Proporción p (q = 1 − p)' })
  p?: number;

  @ApiPropertyOptional({ example: 2024, description: 'Semilla para M.A.S. reproducible' })
  semilla?: number;
}
