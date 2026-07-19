# SIAD-CORE

Monorepo backend: motor estadístico (`@siad/domain`) + API NestJS (`@siad/api`).

- **docs/** — contrato y especificación
- **config/** — perfil UNHEVAL (`perfil-unheval.json`)
- **Base de datos:** PostgreSQL (Supabase) vía Prisma

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

**Endpoints útiles**

- **Swagger UI:** `http://localhost:3000/api/docs`
- `GET /api/v1/health` — API viva  
- `GET /api/v1/health/db` — conexión PostgreSQL + conteo de egresados  
- `POST /api/v1/muestreo/calcular` — genera muestra M.A.S.  
- `GET /api/v1/reporte/resumen` — tablas y datos para gráficos  

Variables: `apps/api/.env` (`DATABASE_URL`, `CORS_ORIGIN`). **No subir `.env` a Git.**
