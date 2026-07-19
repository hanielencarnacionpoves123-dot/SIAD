"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const path_1 = require("path");
const XLSX = __importStar(require("xlsx"));
const prisma = new client_1.PrismaClient();
function excelPath() {
    if (process.env.SIAD_EXCEL_PATH) {
        return (0, path_1.join)(process.cwd(), process.env.SIAD_EXCEL_PATH);
    }
    return (0, path_1.join)(process.cwd(), '..', '..', '..', 'Documentos', 'unheval_egresados2024_0.xlsx');
}
function parseDate(value) {
    if (value instanceof Date)
        return value;
    if (typeof value === 'number') {
        const d = XLSX.SSF.parse_date_code(value);
        if (d)
            return new Date(d.y, d.m - 1, d.d);
    }
    return null;
}
async function main() {
    const path = excelPath();
    const wb = XLSX.readFile(path);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
    await prisma.muestreoSeleccion.deleteMany();
    await prisma.muestreoCorrida.deleteMany();
    await prisma.egresado.deleteMany();
    const data = rows.map((row) => ({
        departamento: row.DEPARTAMENTO != null ? String(row.DEPARTAMENTO) : null,
        provincia: row.PROVINCIA != null ? String(row.PROVINCIA) : null,
        distrito: row.DISTRITO != null ? String(row.DISTRITO) : null,
        escuelaAcademica: row.ESCUELA_ACADEMICA != null ? String(row.ESCUELA_ACADEMICA) : null,
        sede: row.SEDE != null ? String(row.SEDE) : null,
        fechaNacimiento: parseDate(row.FECHA_NACIMIENTO),
        edad: row.EDAD != null ? Number(row.EDAD) : null,
        sexo: row.SEXO != null ? String(row.SEXO) : null,
        anioEgreso: row.ANIO_EGRESO != null ? Number(row.ANIO_EGRESO) : null,
        semestreEgreso: row.SEMESTRE_EGRESO != null ? Number(row.SEMESTRE_EGRESO) : null,
        promedioFinal: row.PROMEDIO_FINAL != null ? Number(row.PROMEDIO_FINAL) : null,
        anioMatricula1: row.ANIO_MATRICULA1 != null ? Number(row.ANIO_MATRICULA1) : null,
        semestreMatricula1: row.SEMESTRE_MATRICULA1 != null ? Number(row.SEMESTRE_MATRICULA1) : null,
    }));
    await prisma.egresado.createMany({ data });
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
//# sourceMappingURL=seed.js.map