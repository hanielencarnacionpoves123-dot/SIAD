# Contrato de especificación — SIAD

**Sistema Inteligente de Análisis de Datos**  
Versión: **1.0** · Fecha: **2026-07-18** · Estado: **Borrador para validación**

Este documento fija **reglas de cálculo estadístico** y **contratos de API** entre backend, frontend y redacción de la tesis. Todo el código debe cumplirlo; las pruebas unitarias validan estas reglas, no suposiciones implícitas.

### Capas del contrato (importante)

| Capa | ¿Qué es? | ¿Sirve para cualquier Excel? |
|------|-----------|------------------------------|
| **A — Motor estadístico** | §4 M.A.S., §5 tablas de frecuencia, §6 medidas, §5.5 Sturges, redondeos | **Sí.** Solo necesita **N**, parámetros de muestreo y, por variable, su **tipo** (nominal / discreta / continua). |
| **B — Perfil de dataset (v1)** | §2 columnas concretas, §3 tres variables UNHEVAL, unidad de análisis “egresado UNHEVAL” | **No.** Es la configuración del archivo **`unheval_egresados2024_0.xlsx`** y de la tesis actual. |

- **Hoy (v1):** el sistema implementa **A + B** (tesis UNHEVAL).
- **Otro Excel en el futuro:** se reutiliza **A** igual; se define un **nuevo perfil B′** (mapeo de columnas + tipos de variable + metadatos). La API puede seguir siendo `GET /reporte/variable/:codigo` si `:codigo` es el nombre de columna del perfil activo.
- **Subir Excel arbitrario sin perfil:** no está en v1; haría falta importación genérica + **clasificación de variables** (manual o asistida) antes de aplicar **A**.

---

## 1. Alcance

| Incluye | No incluye (v1) |
|--------|------------------|
| Importación estática del dataset UNHEVAL egresados 2024 | Actualización automática desde datosabiertos.gob.pe |
| M.A.S.: cálculo de **n** y selección sin reemplazo | Muestreo estratificado, sistemático o por conglomerados |
| Análisis descriptivo de **3 variables** sobre la **muestra** | Inferencia (intervalos de confianza, pruebas de hipótesis) |
| Tablas de frecuencia y payloads para gráficos | Export PDF/Word del informe completo |
| Perfil **UNHEVAL** al 100 % (§2, §3, `config/perfil-unheval.json`) | Upload Excel arbitrario, multi-dataset, detección automática de tipos (**v1.1**) |

### 1.1 Hoja de ruta acordada

| Fase | Objetivo | Criterio de “listo” |
|------|----------|---------------------|
| **v1 (prioridad tesis)** | SIAD con **un solo perfil**: `unheval_egresados2024_0.xlsx` | V1–V9 + 3 variables + UI de resultados = documentos del docente |
| **v1.1 (si hay tiempo)** | Otros Excel vía **nuevo perfil** o import + configuración de columnas/tipos | Mismo motor **A**; nuevo JSON de perfil; sin cambiar fórmulas |

**Regla de implementación:** el dominio estadístico **no** importa nombres UNHEVAL; solo lee el **perfil activo** (v1: siempre UNHEVAL).

---

## 2. Fuente de datos

### 2.1 Archivo

- **Ruta de referencia:** `Documentos/unheval_egresados2024_0.xlsx` (raíz del repo SIAD, fuera de SIAD-CORE)
- **Perfil:** `SIAD-CORE/config/perfil-unheval.json`
- **Contrato:** `SIAD-CORE/docs/CONTRATO-SIAD.md`
- **Hoja:** primera hoja activa (`Worksheet`)
- **Fila de encabezado:** fila 1
- **Registros de datos:** filas 2…N+1

### 2.2 Población

| Concepto | Valor contractual |
|----------|-------------------|
| **Unidad de análisis** | Un egresado de pregrado UNHEVAL (cohorte en dataset 2024) |
| **Población N** | **1032** registros con al menos un campo identificador no vacío en la fila importada |
| **Nota documental** | `ESTRUCTURA.docx` menciona 1033; **prevalece N = 1032** del Excel oficial salvo corrección explícita del docente |

### 2.3 Columnas del Excel

| Columna | Tipo en BD | Uso en SIAD v1 |
|---------|-----------|----------------|
| `DEPARTAMENTO` | texto | Metadato / futuro |
| `PROVINCIA` | texto | Metadato / futuro |
| `DISTRITO` | texto | Metadato / futuro |
| `ESCUELA_ACADEMICA` | texto | **Variable de estudio 1** |
| `SEDE` | texto | Metadato |
| `FECHA_NACIMIENTO` | fecha | Metadato |
| `EDAD` | entero | **Variable de estudio 2** |
| `SEXO` | texto | Metadato |
| `ANIO_EGRESO` | entero | Metadato |
| `SEMESTRE_EGRESO` | entero | Metadato |
| `PROMEDIO_FINAL` | decimal | **Variable de estudio 3** |
| `ANIO_MATRICULA1` | entero | Metadato |
| `SEMESTRE_MATRICULA1` | entero | Metadato |

### 2.4 Identificador interno

- Cada fila importada recibe **`id`** entero autoincremental **1…N** en el orden de lectura del Excel (marco muestral para M.A.S.).
- La selección aleatoria opera sobre **`id`**, no sobre el orden visual del archivo.

### 2.5 Criterios de inclusión / exclusión (v1)

- **Inclusión:** fila con `ESCUELA_ACADEMICA`, `EDAD` y `PROMEDIO_FINAL` no nulos para análisis multivariable; para tablas univariadas, se usan registros de la **muestra activa** con valor no nulo en esa variable.
- **Exclusión:** filas completamente vacías; duplicados exactos en las 13 columnas (registrar conteo en log de importación).

### 2.6 Perfil de dataset (v1 — UNHEVAL)

Archivo de configuración: **`config/perfil-unheval.json`**. El backend carga este perfil al arrancar (v1); sustituye hardcode en código.

Esquema **`DatasetPerfil`**:

| Campo | Descripción |
|-------|-------------|
| `id` | Identificador interno del dataset |
| `nombre` | Título para UI e informe |
| `archivoReferencia` | Nombre del Excel esperado en importación inicial |
| `unidadAnalisis` | Texto metodológico (Cap. III–IV) |
| `columnas` | Todas las columnas importadas → tipo SQL lógico |
| `variablesEstudio` | Subconjunto analizado: `codigo`, `tipoEstadistico`, `etiqueta`, gráficos |
| `inclusionMultivariable` | Columnas que deben ser no nulas (si aplica) |

Solo las entradas en **`variablesEstudio`** generan reportes en v1. El resto de `columnas` se persisten como metadatos.

**v1.1 (futuro):** varios archivos `config/perfil-*.json` + `datasetActivoId` en BD o env; misma forma de `DatasetPerfil`.

---

## 3. Variables de estudio (Cap. III)

Configuración **fija** en v1 (no inferencia automática de tipo en producción hasta validar):

| Variable | `codigo` API | Naturaleza | Tipo | Escala | Gráficos obligatorios |
|----------|--------------|------------|------|--------|------------------------|
| Escuela académica | `ESCUELA_ACADEMICA` | Cualitativa | **Nominal** | Nominal | Barras (fi), pastel (hi %) |
| Edad al egreso | `EDAD` | Cuantitativa | **Discreta** | Razón | Barras (fi), **ojiva** (Fi o polígono sobre fi) |
| Promedio final | `PROMEDIO_FINAL` | Cuantitativa | **Continua** | Razón (10.00–20.00) | **Histograma** (hi %), tabla agrupada Sturges |

---

## 4. Muestreo aleatorio simple (M.A.S.)

### 4.1 Parámetros por defecto

| Parámetro | Símbolo | Valor por defecto |
|-----------|---------|-------------------|
| Nivel de confianza | 1 − α | **0,95** (95 %) |
| Nivel de significancia | α | 0,05 → **α/2 = 0,025** |
| Probabilidad para Z | 1 − α/2 | **0,975** |
| **Z** | Z | Se **calcula** desde el N.C. (§4.1.1); con 95 % resulta **≈ 1,96** |
| Proporción | p | **0,5** |
| | q = 1 − p | **0,5** |
| Error máximo | e | **0,05** (5 %) |
| Población | N | **1032** (valor **N** importado en tiempo de ejecución) |

#### 4.1.1 Cálculo de Z (no fijo salvo que el N.C. lo determine)

1. `alpha = 1 - nivelConfianza`
2. `probabilidadZ = 1 - alpha/2`
3. `Z = round( Φ⁻¹(probabilidadZ), 2 )` — cuantil de la normal estándar (equivalente a `round(qnorm(probabilidadZ), 2)` en R).

El backend **recalcula Z** si el usuario cambia `nivelConfianza`; no hardcodear 1,96 excepto como resultado de 95 %.

### 4.2 Tamaño muestral — cadena del material docente (población conocida)

**Muestra inicial (n₀)** — población finita (formula del Word / R):

```
n₀ = (Z² · p · q · N) / (e² · (N − 1) + Z² · p · q)
```

**Ejemplo con defaults** (N = 1032, Z = 1,96, p = q = 0,5, e = 0,05):

- **n₀ ≈ 280,147…**
- **n_f ≈ 220,335…**

**Muestra final corregida (n_f)** — paso obligatorio antes de seleccionar unidades:

```
n_f = n₀ / (1 + n₀ / N)
```

> En el apunte R del docente, el tamaño usado en `sample(1:N, …)` corresponde a **n_f redondeado** (ej. nf = 1297,429 → **1297**), no a n₀.

### 4.3 Entero n para M.A.S. (basado en fórmulas, no constante)

| Paso | Regla |
|------|--------|
| 1 | Calcular **n₀** y **n_f** en precisión completa (double). |
| 2 | **n = redondeo matemático(n_f)** → entero para `sample(1:N, n, replace=FALSE)`. |
| 3 | Exponer en API **n₀**, **n_f** (sin redondear a enteros) y **n** (entero). |

- **No** usar un n fijo (280 u otro) en código: **n** depende siempre de **N**, **Z(N.C.)**, **p**, **q**, **e**.
- **n₀** se reporta en la tesis como paso intermedio; **n_f** y **n** son los valores metodológicamente correctos para la muestra final (más exactos que truncar n₀).
- Alternativa conservadora (solo si el docente lo pide): `n = ⌈n_f⌉` — documentar en la corrida de muestreo.
- **Restricción:** `1 ≤ n ≤ N`; si el cálculo excede N, responder error `400`.

### 4.4 Selección aleatoria

- **Método:** M.A.S. **sin reemplazo** sobre el conjunto de `id` ∈ {1,…,N}.
- **Semilla:** `semilla = 2024` (entero fijo, documentado en tesis y anexo para reproducibilidad).
- **Algoritmo:** generador determinista (p. ej. PRNG con semilla en backend); equivalente conceptual a `sample(1:N, n, replace = FALSE)` en R.
- **Persistencia:** la muestra activa se guarda en BD (tabla de corrida de muestreo) con timestamp y parámetros usados.

### 4.5 Ámbito del análisis

- Tablas de frecuencia, gráficos y **medidas de resumen** del Cap. V se calculan sobre **la muestra activa** (tamaño **n**), salvo endpoints explícitos de población.

---

## 5. Tablas de frecuencia

### 5.1 Notación común

| Campo JSON | Símbolo docente | Definición |
|------------|-----------------|------------|
| `fi` | f_i | Frecuencia absoluta simple |
| `hi` | h_i | f_i / n |
| `hiPorc` | h_i % | h_i × 100 |
| `Fi` | F_i | ∑ f_i acumulada (modalidades ordenadas) |
| `Hi` | H_i | F_i / n |
| `HiPorc` | H_i % | H_i × 100 |

- **n** = tamaño de la muestra con valor válido en esa variable (puede ser ≤ n global si hay nulos).

### 5.2 Redondeo en tablas

| Salida | Regla (igual que R del docente) |
|--------|----------------------------------|
| `hi`, `Hi` | **3 decimales** (`round(x, 3)`) |
| `hiPorc`, `HiPorc` | **3 decimales** |
| `fi`, `Fi` | enteros |
| Cálculos internos | precisión IEEE double; redondear solo al serializar |

### 5.3 Cualitativa nominal — `ESCUELA_ACADEMICA`

- Modalidades = valores distintos en la muestra.
- **Orden de filas:** frecuencia **descendente**; empate → orden alfabético ascendente del nombre.
- **Columnas mínimas:** `modalidad`, `fi`, `hi`, `hiPorc`.
- **Columnas opcionales v1:** no exigir Fi/Hi (el material Caso 1 nominal no las usa); si el front las muestra, deben ser consistentes con el orden anterior.

### 5.4 Cuantitativa discreta — `EDAD`

- Modalidades = valores enteros observados (no agrupar en clases en v1).
- **Orden de filas:** valor numérico **ascendente**.
- **Columnas:** `modalidad` (edad), `fi`, `Fi`, `hi`, `Hi`, `hiPorc`, `HiPorc`.
- **Gráfico ojiva:** eje X = edad ordenada; serie de frecuencias absolutas `fi` unida por línea (`type: "line"` sobre barras).

### 5.5 Cuantitativa continua — `PROMEDIO_FINAL` (agrupada)

Procedimiento alineado a *Muestreo - libro vs FINAL estadistica haniel* (Sturges + intervalos).

**Paso 1 — Rango**

```
R = max(x) − min(x)   sobre valores válidos en muestra
```

**Paso 2 — Número de clases**

```
m = redondeo_matemático( 1 + 3,322 · log10(n) )
```

- `log10` es logaritmo decimal (como en el ejemplo m = 1 + 3,3·log(20) ≈ 5).
- **mínimo m = 1** si n es muy pequeño (no aplica con n ≈ 280).

**Paso 3 — Amplitud**

```
C = R / m
```

- No redondear C a “números bonitos” en v1; usar C exacto en coma flotante.

**Paso 4 — Límites de clase**

- Primera clase: `Li₁ = min(x)`.
- Para k = 1…m: `Li_k = Li₁ + (k−1)·C`, `Ls_k = Li_k + C`.
- **Intervalos:** `[Li, Ls)` para k = 1…m−1.
- **Última clase:** `[Li_m, Ls_m]` **cerrada en ambos extremos** (como tabla BCP: último intervalo incluye el máximo).

**Paso 5 — Marca de clase**

```
Xi_k = (Li_k + Ls_k) / 2
```

**Paso 6 — Asignación de observaciones**

- Cada valor se asigna a exactamente una clase según las reglas anteriores; el valor **máximo** cae en la última clase.

**Columnas de fila:** `Li`, `Ls`, `Xi`, `fi`, `Fi`, `hi`, `Hi`, `hiPorc`, `HiPorc`, `etiqueta` (p. ej. `"[11.0 – 11.89)"`).

**Histograma:** barras sobre marcas `Xi` o intervalos; altura = **`hiPorc`** (frecuencia relativa porcentual), coherente con el enunciado del docente.

---

## 6. Medidas de resumen

Se calculan sobre los **valores crudos de la muestra** (no sobre marcas de clase), salvo que en el futuro se exija media agrupada.

| Medida | Símbolo | Fórmula (muestra, n válidos) |
|--------|---------|------------------------------|
| Media aritmética | x̄ | ∑x / n |
| Mediana | Me | Función mediana (promedio de dos centrales si n par) |
| Moda | Mo | Valor(es) con mayor frecuencia; **empate** → devolver **todos** los valores modales en array `moda` |
| Varianza muestral | S² | ∑(x−x̄)² / (n−1) |
| Desviación estándar | S | √S² |
| Coeficiente de variación | CV % | (S / x̄) × 100 si x̄ ≠ 0; si x̄ = 0 → `null` |

**Por variable:**

| Variable | Media | Mediana | Moda | Dispersión |
|----------|-------|---------|------|------------|
| `ESCUELA_ACADEMICA` | no | no | **sí** (categoría) | no |
| `EDAD` | sí | sí | sí | sí |
| `PROMEDIO_FINAL` | sí | sí | sí | sí |

**Redondeo en API (presentación):** 4 decimales para x̄, Me, S, S²; 2 decimales para CV %; moda categórica como texto, numérica como número.

---

## 7. Contratos API (REST)

**Base URL:** `/api/v1`  
**Formato:** JSON, UTF-8  
**Errores:** `{ "error": { "codigo": string, "mensaje": string } }`

### 7.1 `GET /api/v1/poblacion/resumen`

**Descripción:** Metadatos de la población importada (no depende de la muestra).

**Respuesta 200:**

```json
{
  "poblacion": {
    "N": 1032,
    "fuente": "unheval_egresados2024_0.xlsx",
    "fechaImportacion": "2026-07-18T12:00:00.000Z"
  },
  "variablesDisponibles": [
    {
      "codigo": "ESCUELA_ACADEMICA",
      "tipo": "cualitativa_nominal"
    },
    {
      "codigo": "EDAD",
      "tipo": "cuantitativa_discreta"
    },
    {
      "codigo": "PROMEDIO_FINAL",
      "tipo": "cuantitativa_continua"
    }
  ]
}
```

---

### 7.2 `POST /api/v1/muestreo/calcular`

**Descripción:** Calcula n, persiste nueva muestra y la deja como **muestra activa**.

**Body (opcional):**

```json
{
  "nivelConfianza": 0.95,
  "errorMaximo": 0.05,
  "p": 0.5,
  "semilla": 2024
}
```

**Respuesta 200:**

```json
{
  "parametros": {
    "N": 1032,
    "nivelConfianza": 0.95,
    "alpha": 0.05,
    "probabilidadZ": 0.975,
    "Z": 1.96,
    "p": 0.5,
    "q": 0.5,
    "errorMaximo": 0.05,
    "n0": 280.147,
    "nf": 220.335,
    "n": 220,
    "semilla": 2024,
    "metodo": "MAS_sin_reemplazo"
  },
  "muestreoId": "uuid-o-entero",
  "idsSeleccionados": [12, 45, 78]
}
```

- `idsSeleccionados`: lista de **n** enteros; en respuestas grandes puede omitirse y consultarse vía `GET .../datos` (v1 puede truncar a metadatos si n > 500).

---

### 7.3 `GET /api/v1/muestreo/activo`

**Descripción:** Parámetros de la corrida de muestreo vigente.

**Respuesta 200:** mismo bloque `parametros` que §7.2 + `muestreoId`, `fecha`.

**404:** no hay muestra activa (cliente debe llamar a `calcular`).

---

### 7.4 `GET /api/v1/muestreo/datos`

**Query:** `page`, `pageSize` (opcional, default pageSize=50).

**Respuesta 200:**

```json
{
  "muestreoId": "...",
  "n": 280,
  "total": 280,
  "page": 1,
  "pageSize": 50,
  "registros": [
    {
      "id": 12,
      "escuelaAcademica": "ARQUITECTURA",
      "edad": 29,
      "promedioFinal": 12.41
    }
  ]
}
```

- v1 puede devolver solo campos de estudio + `id`; columnas extra bajo query `?campos=completo` en versión futura.

---

### 7.5 `GET /api/v1/reporte/variable/:codigo`

**`:codigo`:** `ESCUELA_ACADEMICA` | `EDAD` | `PROMEDIO_FINAL`

**Respuesta 200 (núcleo común):**

```json
{
  "muestreoId": "...",
  "variable": {
    "codigo": "EDAD",
    "etiqueta": "Edad al egreso",
    "naturaleza": "cuantitativa",
    "tipo": "discreta",
    "nValidos": 280
  },
  "tabla": {
    "tipo": "discreta",
    "filas": [
      {
        "modalidad": 20,
        "fi": 5,
        "Fi": 5,
        "hi": 0.018,
        "Hi": 0.018,
        "hiPorc": 1.786,
        "HiPorc": 1.786
      }
    ],
    "totales": { "fi": 280, "hi": 1, "hiPorc": 100 }
  },
  "graficos": {
    "barras": {
      "labels": ["20", "21"],
      "fi": [5, 8],
      "hiPorc": [1.786, 2.857]
    },
    "ojiva": {
      "labels": ["20", "21"],
      "Fi": [5, 13]
    }
  },
  "resumen": {
    "media": 26.12,
    "mediana": 25,
    "moda": [24],
    "varianza": 18.45,
    "desviacionEstandar": 4.295,
    "coeficienteVariacionPorc": 16.44
  }
}
```

**Variantes:**

- **Nominal:** `tabla.tipo = "nominal"`; filas sin `Fi`/`Hi` obligatorios; `graficos.pastel` con `labels` y `hiPorc`; `resumen` solo `{ "moda": ["CIENCIAS CONTABLES Y FINANCIERAS"] }`.
- **Continua:** `tabla.tipo = "agrupada_sturges"`; filas con `Li`, `Ls`, `Xi`; `graficos.histograma` con `Xi` y `hiPorc`; bloque `sturges`: `{ "R", "m", "C", "min", "max" }`.

**404:** muestra activa inexistente.  
**400:** código de variable no soportado.

---

### 7.6 `GET /api/v1/reporte/resumen`

**Descripción:** Tres variables en un solo payload (página “Resultados” del front).

**Respuesta 200:**

```json
{
  "muestreoId": "...",
  "parametrosMuestreo": { },
  "variables": [
    { "codigo": "ESCUELA_ACADEMICA", "..." : "..." },
    { "codigo": "EDAD", "..." : "..." },
    { "codigo": "PROMEDIO_FINAL", "..." : "..." }
  ]
}
```

Cada elemento tiene la misma forma que §7.5.

---

## 8. Contrato frontend (consumo)

- El frontend **no recalcula** frecuencias ni n; solo renderiza JSON.
- Gráficos:
  - **Recharts / Chart.js** reciben arrays de `graficos.*` sin transformación estadística adicional.
- Copy metodológico en UI: mostrar N, n, Z, e, modo `n0`/`nf`, semilla, tipo de muestreo.
- Idioma de interfaz: **español**.

---

## 9. Validación y pruebas de aceptación

| ID | Criterio |
|----|----------|
| V1 | N importado = **1032** |
| V2 | Con defaults, `n0` ≈ **280,147** (tolerancia ±0,01) |
| V3 | Con defaults, `nf` ≈ **220,335** (tolerancia ±0,01) |
| V4 | **n = round(n_f)** con defaults → **n = 220** (no constante hardcodeada) |
| V5 | Misma `semilla` + parámetros → mismos `idsSeleccionados` |
| V6 | ∑ `fi` = n válidos por variable |
| V7 | Última fila: `Fi` = n y `HiPorc` = 100 (discreta/continua) |
| V8 | Sturges: m = round(1 + 3,322·log10(n)) con n = n válidos de `PROMEDIO_FINAL` |
| V9 | `hi` y `hiPorc` coherentes: `hiPorc` ≈ `hi × 100` tras redondeo |

---

## 10. Pendientes de validación (docente / equipo)

- [ ] Confirmar redondeo de **n**: `round(n_f)` (recomendado, coherente con R) vs `ceil(n_f)`.
- [ ] Confirmar si tablas nominales deben incluir **Fi / Hi** además de fi / hi %.
- [ ] Confirmar redondeo de **Z** (1,96 vs más decimales) en fórmula de n₀.
- [ ] Aprobar **semilla 2024** o proponer otra fija.

**Firma de conformidad (opcional):**

| Rol | Nombre | Fecha | Modo n acordado |
|-----|--------|-------|-----------------|
| Docente estadística | | | round(n_f) / ceil(n_f) |
| Desarrollo SIAD | | | |

---

## 11. Control de cambios

| Versión | Cambio |
|---------|--------|
| 1.0 | Contrato inicial: datos UNHEVAL, M.A.S., 3 variables, API v1 |
| 1.0.1 | Hoja de ruta v1/v1.1; `DatasetPerfil`; `config/perfil-unheval.json` |

Cambios en fórmulas o JSON **breaking** incrementan versión de API (`/api/v2`).
