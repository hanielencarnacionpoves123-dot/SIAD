import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';
import { leerExcelEgresados } from '../src/aplicacion/dataset/excel-egresados.service';

const prisma = new PrismaClient();

function excelPath(): string {
  if (process.env.SIAD_EXCEL_PATH) {
    return join(process.cwd(), process.env.SIAD_EXCEL_PATH);
  }
  return join(process.cwd(), '..', '..', '..', 'Documentos', 'unheval_egresados2024_0.xlsx');
}

async function main() {
  const path = excelPath();
  const buffer = readFileSync(path);
  const lectura = leerExcelEgresados(buffer);

  await prisma.muestreoSeleccion.deleteMany();
  await prisma.muestreoCorrida.deleteMany();
  await prisma.egresado.deleteMany();

  await prisma.egresado.createMany({ data: lectura.filasEgresado });

  const perfilVars = [
    'DISTRITO',
    'SEXO',
    'ESCUELA_ACADEMICA',
    'SEMESTRE_EGRESO',
    'ANIO_MATRICULA1',
    'CICLOS_CURSADOS',
    'ANIOS_ESTUDIO',
    'EDAD',
    'PROMEDIO_FINAL',
  ];

  await prisma.configuracionSiad.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      nombreArchivo: path.split(/[/\\]/).pop() ?? 'unheval.xlsx',
      importadoEn: new Date(),
      variablesSeleccionadas: perfilVars,
    },
    update: {
      nombreArchivo: path.split(/[/\\]/).pop() ?? 'unheval.xlsx',
      importadoEn: new Date(),
      variablesSeleccionadas: perfilVars,
    },
  });

  const count = await prisma.egresado.count();
  console.log(`Seed OK: ${count} egresados desde ${path}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
