# Foro de Jóvenes 2026

Aplicación web completa para la inscripción de estudiantes a las propuestas del Foro de Jóvenes de una escuela secundaria técnica, con cupos por curso, turno y género, y rotación de 3 turnos.

- **Frontend y backend**: Next.js (App Router), React, TypeScript, Tailwind CSS y componentes estilo shadcn/ui.
- **Datos**: Prisma Postgres (PostgreSQL) en producción; SQLite aislado solo para los tests de integración.
- **Validación**: Zod.
- **Tests**: Vitest (motor de equidad, inscripción, panel y Sheets mockeado).
- **Integración**: Google Sheets API v4 con service account.

## Requisitos

- Node.js 18.18 o superior (probado con Node 18.19).
- Una base PostgreSQL para desarrollo local, o las variables de Prisma Postgres de Vercel.
- Un spreadsheet de Google y un service account si se quiere sincronización (opcional: la app funciona sin esto).

## Instalación y ejecución

```bash
npm install
# Crear .env con DATABASE_URL (Postgres) y el resto de las variables de la tabla siguiente
npm run setup   # prisma db push + seed: 12 cursos, 14 propuestas y 337 estudiantes
npm run dev
```

El seed es idempotente: si los datos ya existen, no se duplican ni se borran. Se puede volver a correr sin perder inscripciones.

- Formulario público: <http://localhost:3000>
- Panel docente: <http://localhost:3000/docentes> (contraseña: `TEACHER_PASSWORD` en `.env`)

Para producción local:

```bash
npm run build
npm start
```

## Deploy en Vercel con Prisma Postgres

La integración de Prisma Postgres de Vercel administra las variables de conexión; no las crees a mano.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión directa. La usan las migraciones, `prisma db push` y el seed. |
| `DATABASE_URL_POOLED` | Conexión agrupada. La usa la app en runtime serverless (`src/lib/db.ts`). |
| `POSTGRES_URL`, `PRISMA_DATABASE_URL` | Alias de `DATABASE_URL` que puede publicar la integración. |

- No crees `DATABASE_URL` manualmente. Si ya existe una variable vacía con ese nombre, borrala antes de conectar la integración.
- El `postinstall` ejecuta `prisma generate`, así que el build de Vercel genera el cliente automáticamente.
- Si cambiás `prisma/schema.prisma` o `src/lib/db.ts`, hacé un redeploy **sin caché** (desmarcá "Use existing build cache").

### Migrar y seedear producción desde local

```bash
# 1. Descargar las variables del proyecto de Vercel
npx vercel env pull .env.production.local

# 2. Aplicar el schema usando la conexión directa, NO la pooled
npx dotenv-cli -e .env.production.local -- npx prisma db push

# 3. Cargar los datos iniciales (idempotente)
npx dotenv-cli -e .env.production.local -- npm run db:seed
```

Si preferís no usar `dotenv-cli`, exportá manualmente la conexión directa copiada desde Vercel → Storage → tu base Prisma Postgres:

```bash
export DATABASE_URL="postgres://..."
npx prisma db push
npm run db:seed
```

### Verificación

1. Abrí la URL pública.
2. Confirmá que aparecen las 14 propuestas en el formulario.
3. Completá una inscripción de prueba y verificá que se vea en el panel docente.

Si la app no muestra propuestas, revisá que el seed haya corrido contra la base correcta y que `DATABASE_URL_POOLED` esté configurada en Vercel.

### Variables de entorno

| Variable | Descripción | Default |
| --- | --- | --- |
| `DATABASE_URL` | Conexión directa a PostgreSQL; se usa para migraciones, `prisma db push` y seed | obligatoria |
| `DATABASE_URL_POOLED` | Conexión agrupada para runtime serverless; si falta, se usa `DATABASE_URL` | recomendada en Vercel |
| `TEACHER_PASSWORD` | Contraseña del panel docente | obligatoria |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Correo del service account | opcional |
| `GOOGLE_PRIVATE_KEY` | Clave privada con `\n` literales | opcional |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | Id del spreadsheet | opcional |
| `GOOGLE_SHEETS_AUTO_SYNC` | `true` habilita el debounce de 30 s | `false` |
| `PROPOSAL_COUNT` | Cantidad de propuestas | `14` |
| `GROUPS_PER_PROPOSAL` | Grupos por propuesta | `3` |
| `CHOICES_PER_STUDENT` | Propuestas que elige cada estudiante | `3` |
| `BASE_SLOT_CAPACITY` | Cupo base por curso+propuesta+turno (3°A y 3°B usan 6) | `4` |
| `METRICS_MIN_CELL` | Mínimo de casos para publicar una celda agregada | `3` |

Los parámetros también pueden cambiarse en la fila `equityConfig` de la tabla `Setting`. Si cambiás `PROPOSAL_COUNT` o `GROUPS_PER_PROPOSAL`, volvé a correr `npm run setup` para recrear grupos.

### Comandos

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm test` | 30 tests con Vitest (SQLite aislado en `prisma/test.db`) |
| `npm run db:push` | Sincronizar el schema con la base configurada |
| `npm run db:seed` | Cargar o completar los datos iniciales (idempotente) |
| `npm run seed` | Alias de `db:seed` |
| `npm run setup` | `db:push` + `db:seed` |

## Datos iniciales

El seed es determinista y genera:

- Los 12 cursos con la nomenclatura exacta: `1°A`, `1°B`, `2°A`, `2°B`, `3°A`, `3°B`, `5°MMO`, `5°IP`, `6°MMO`, `6°IP`, `7°MMO`, `7°IP`. Los 4° años organizan y no se cargan como asistentes.
- 14 propuestas reales del Foro 2026 (por ejemplo "Ludopatía en la secundaria", "Salud mental y alimentación" y "Ciberbullying en la escuela secundaria"), con 3 grupos cada una.
- 337 estudiantes con las cantidades reales de cada curso: 35 en `1°A`, 35 en `1°B`, 34 en `2°A`, 35 en `2°B`, 38 en `3°A`, 38 en `3°B`, 32 en `5°MMO`, 18 en `5°IP`, 23 en `6°MMO`, 13 en `6°IP`, 24 en `7°MMO` y 12 en `7°IP`. Incluye 8 estudiantes no binaries, 5 que prefirieron no decir y 7 nombres autopercibidos.
- Casos de desbalance estructural: `1°B` tiene mayoría de mujeres y `2°A` mayoría de varones, para probar el algoritmo.

El seed usa `upsert` sobre claves estables (id de curso, id de propuesta, `proposalId + index` de grupo, `nameKey` de estudiante). Correrlo dos veces no duplica registros ni borra inscripciones existentes.

## Formulario de inscripción

La ruta `/` es pública. Se cargan nombre, apellido, curso, género y un nombre autopercibido opcional ("¿Cómo querés que te llamemos?"). Después se muestran las propuestas con lugar para ese perfil y se eligen exactamente 3.

La confirmación (`POST /api/inscripciones`) valida todo con Zod, revalida los cupos **dentro de una transacción** y crea las 3 inscripciones juntas. Si una propuesta se completó en el medio, no se crea nada: se devuelve el aviso y las alternativas, y el formulario conserva los datos ya cargados. Tampoco se permite duplicar propuesta ni inscribir dos veces a la misma persona (nombre + apellido + curso).

## Panel docente

Ruta `/docentes`, protegida con `TEACHER_PASSWORD` mediante una cookie httpOnly con token HMAC (la contraseña nunca viaja en la cookie). El formulario público no puede borrar nada; las acciones destructivas viven acá:

- **Por propuesta**: 3 grupos con nombre, apellido, nombre elegido, curso, año, género y grupo. Cada fila tiene un botón para eliminar esa inscripción y hay un botón "Eliminar toda la tabla" que vacía solo la propuesta filtrada. Ambos piden confirmación. Al borrar una fila, el estudiante conserva sus otras inscripciones; si era la última, sigue cargado en la base.
- **Por curso** y **Métricas de equidad**: vistas de solo lectura (estudiantes con sus 3 propuestas y grupos; agregado por propuesta × grupo × año × curso × género con 4 categorías).
- Exportación CSV de cada tabla (con BOM para Excel) y botón "Sincronizar con Google Sheets" con el estado de la última sync.
- Todo borrado exitoso reprograma la sync automática con el mismo debounce de 30 s que el alta. Si Sheets falla, la eliminación ya fue respondida y no se bloquea.

## Asignación de turnos

El motor vive en `src/lib/equity.ts` y es una función pura: recibe el estado (grupos e inscripciones) y devuelve decisiones. La misma función calcula las propuestas disponibles y elige el turno al confirmar, así que no puede haber diferencia entre "se mostró" y "se asignó".

- **Orden de llegada**: cada propuesta se llena por el turno 1 y solo se pasa al 2 (y después al 3) cuando el cupo del curso o del género está lleno. No hay balanceo por carga ni tope por año.
- **Cupo por curso y turno**: 4 estudiantes por propuesta y turno (12 en los tres turnos). En `3°A` y `3°B` el cupo es 6 por turno (18 en total) porque tienen 38 estudiantes.
- **Cupo por género**: 50/50 dentro de cada turno. Cada género binario puede ocupar hasta la mitad del cupo (2, o 3 en `3°A`/`3°B`). `No binario` y `Prefiero no decir` no tienen cupo propio: ocupan lugares del cupo total, así que pueden entrar mientras quede lugar.
- **Rotación**: el índice del grupo (1, 2 o 3) es el turno. Al confirmar, las 3 propuestas se resuelven juntas con backtracking, respetando el orden en que el estudiante las eligió. Cada estudiante queda con una propuesta en cada turno. Si no hay combinación posible, no se crea nada y se ofrecen alternativas.
- **Concurrencia**: en PostgreSQL la inscripción usa una transacción `Serializable` y reintenta ante conflictos. Si dos envíos simultáneos no superan los cupos, comparten el turno más temprano; si uno ya no entra, se mueve al siguiente.
- **Propuesta completa**: se oculta cuando ninguno de sus grupos puede aceptar al perfil; globalmente se marca completa cuando todos sus cupos de curso están llenos.

Fórmulas clave:

```text
participaciones      = estudiantes × CHOICES_PER_STUDENT = 337 × 3 = 1011
grupos               = PROPOSAL_COUNT × GROUPS_PER_PROPOSAL = 14 × 3 = 42
cupo por turno       = 4 (6 en 3°A y 3°B)
cupo por propuesta   = cupo por turno × 3 = 12 (18 en 3°A y 3°B)
cupo por género      = ceil(cupo por turno / 2) = 2 (3 en 3°A y 3°B)
```

Si el turno 1 de una propuesta está lleno para el curso/género, se prueba el turno 2 y luego el 3. Si ninguno sirve, la propuesta no se ofrece.

## Google Sheets

### Configuración

1. En Google Cloud, creá (o elegí) un proyecto y habilitá **Google Sheets API**.
2. Creá un **service account** y descargá su JSON. No lo commitees: se excluye con `.gitignore`.
3. Compartí el spreadsheet con el correo del service account (`...iam.gserviceaccount.com`) con permiso de **Editor**.
4. Completá las variables de Google en `.env` (ver tabla arriba):

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL="cuenta@proyecto.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEETS_SPREADSHEET_ID="id_del_spreadsheet"
GOOGLE_SHEETS_AUTO_SYNC="true"
```

La clave privada va entre comillas dobles con los saltos de línea como `\n` literales.

### Estructura del spreadsheet

- **`Resumen`**: total de inscriptos, participaciones, propuestas activas, estado de cada propuesta y fecha de generación.
- **Una hoja por propuesta**: nombre sanitizado (≤31 caracteres, sin `/ \ ? * [ ]`, sin duplicados), con un bloque de conteo agregado por género y las columnas `Grupo`, `Año`, `Curso`, `Nombre`, `Apellido`, `Nombre elegido`. **No incluye género individual**. El orden de las filas es grupo → año → curso → género → apellido.
- **`Inscripciones`**: `Nombre`, `Apellido`, `Nombre elegido`, `Curso`, `Año`, `Género`, `Propuesta`, `Grupo`.
- **`Métricas`**: agregado por propuesta × grupo × año × curso × género, sin datos personales; celdas con menos de `METRICS_MIN_CELL` casos se publican como `<3`.

### Sync

El botón "Sincronizar con Google Sheets" del panel docente fuerza una sync. Si `GOOGLE_SHEETS_AUTO_SYNC=true`, cada inscripción o borrado programa una sync con **debounce de 30 s**. La escritura es idempotente: se aseguran las hojas, se limpia cada rango y se vuelve a cargar (`values.clear` + `values.update`). Ante un error se reintenta una vez y queda registrado en `SyncStatus`, visible en el panel. **Si Sheets falla o no está configurado, la inscripción no se bloquea.**

> En un proceso Node largo (`next start`) el debounce funciona con `setTimeout`. En despliegues serverless conviene reemplazarlo por un cron que llame a `POST /api/docentes/sync`.

### Troubleshooting

| Síntoma | Causa probable |
| --- | --- |
| Estado `not_configured` | Faltan variables de Google en `.env` |
| `403 Forbidden` | El spreadsheet no está compartido con el service account como Editor |
| `404 Not found` | `GOOGLE_SHEETS_SPREADSHEET_ID` incorrecto |
| `invalid_grant` | Clave privada mal pegada: revisá los `\n` y las comillas |
| Estado `error` en el panel | Revisá `lastError` y los logs del servidor; se reintentó una vez |

## Tratamiento de datos de género

El campo se llama **Género**, es obligatorio y tiene exactamente cuatro opciones: `Femenino`, `Masculino`, `No binario` y `Prefiero no decir`. No hay un campo libre "Otro", no se infiere género a partir del nombre legal y el nombre autopercibido es opcional y nunca reemplaza al nombre legal. La UI usa "estudiantes", voseo rioplatense y evita suponer género en mensajes y validaciones.

- **Panel docente (protegido)**: muestra el género individual y el nombre elegido.
- **Hojas por propuesta en Sheets**: solo agregados por género; no hay columna individual.
- **`Inscripciones` en Sheets**: conserva `Género` con las cuatro etiquetas exactas, porque es la trazabilidad plana acordada. Su acceso debe estar restringido a quien administra el spreadsheet.
- **`Métricas`**: solo agregados, con supresión de celdas con menos de 3 casos.

Esta decisión reduce las copias del dato sensible sin perder la auditoría: el detalle vivo está en la base de datos y en el panel, no se replica en 14 hojas.

## Contribución

El repositorio es <https://github.com/agustinBarbesino/foroDeJovenes2026>. El flujo es obligatorio:

1. **Nunca** trabajar directo sobre `main`. Crear una rama por hito:
   `chore/<descripcion>`, `feat/<descripcion>`, `fix/<descripcion>`, `docs/<descripcion>`.
2. Commits atómicos con [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`. Mensajes en español, con cuerpo cuando el "por qué" no sea obvio.
3. Antes de cada push: `npm run lint && npm run typecheck && npm test`. No pushear con errores.
4. Al terminar el hito, pushear la rama y abrir un Pull Request contra `main` con qué cambia y cómo probarlo.
5. Actualizar `README.md` y `CHANGELOG.md` en cada PR relevante.
6. Nunca commitear `.env`, JSON de service account, `node_modules/`, `dist/` ni `.next/` (ver `.gitignore`).

Historial de hitos: `chore/setup-inicial` → `feat/modelo-datos-y-seed` → `feat/motor-asignacion` → `feat/formulario-inscripcion` → `feat/panel-docentes` → `feat/integracion-sheets` → `docs/readme-final` → `feat/eliminar-inscripciones`.
