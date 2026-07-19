# SIAD — Sistema Inteligente de Análisis de Datos

```
SIAD/
├── SIAD-CORE/           # Monorepo: @siad/domain + @siad/api (NestJS + Prisma)
├── SIAD-FRONTEND/       # React + Vite
└── render.yaml          # Blueprint: API (Web) + frontend (Static Site)
```

Desarrollo backend: ver [SIAD-CORE/README.md](SIAD-CORE/README.md).

## Frontend (local)

```bash
cd SIAD-FRONTEND
npm install
npm run dev
```

Abrir http://localhost:5173 (API en http://localhost:3000; en dev el proxy de Vite usa `/api/v1`).

## Despliegue en Render (2 servicios)

Sí: **un monorepo, dos servicios en Render** (no uno solo):

| Servicio | Tipo Render | Carpeta raíz | Qué hace |
|----------|-------------|--------------|----------|
| **siad-api** | Web Service (Node) | `SIAD-CORE` | NestJS + Prisma → Supabase |
| **siad-frontend** | Static Site | `SIAD-FRONTEND` | Build Vite → carpeta `dist` |

La base de datos sigue en **Supabase** (no hace falta Postgres en Render).

### Pasos

1. **Push** del repo a GitHub (rama `main`).
2. En [Render](https://dashboard.render.com) → **New** → **Blueprint** → repo `SIAD` → aplicar `render.yaml`  
   *(o crear los dos servicios a mano con las mismas rutas y comandos del yaml)*.
3. **siad-api** — variables de entorno:
   - `DATABASE_URL` — URI de Supabase (ver `SIAD-CORE/apps/api/.env.example`)
   - `CORS_ORIGIN` — URL del static site, p. ej. `https://siad-frontend.onrender.com`
4. Primera vez en BD: desde tu PC (con `DATABASE_URL` de prod)  
   `cd SIAD-CORE && npm run db:push`  
   e importar Excel si aplica (`db:seed`).
5. **siad-frontend** — variable de **build**:
   - `VITE_API_URL` = `https://<nombre-api>.onrender.com/api/v1`  
   (la URL pública del Web Service, con `/api/v1`).
6. Redesplegar el frontend tras fijar `VITE_API_URL` (Vite embebe la URL en el build).
7. Actualizar `CORS_ORIGIN` en la API con la URL final del frontend y **redesplegar la API**.

Comprobación: `https://<api>/api/v1/health` y abrir la URL del static site.

### Comandos de referencia (copiar en Render si no usas Blueprint)

**API** — Root directory: `SIAD-CORE`  
- Build: `npm ci && npm run build && npm run db:generate -w @siad/api`  
- Start: `npm run start -w @siad/api`  
- Health check: `/api/v1/health`

**Frontend** — Root directory: `SIAD-FRONTEND`  
- Build: `npm ci && npm run build`  
- Publish directory: `dist`

