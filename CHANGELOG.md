# Changelog

Todos los cambios notables se documentan acá. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Unreleased]

### Added

- Scaffold inicial: Next.js + TypeScript + Tailwind, Prisma/SQLite, Vitest, ESLint.
- `.gitignore` y `.env.example` con exclusión de secretos y credenciales de Google.

### Added

- Schema de Prisma con cursos, estudiantes, propuestas, grupos, inscripciones y estado de sincronización.
- Seed determinista con 12 cursos, 14 propuestas, 337 estudiantes y casos de desbalance de género.

### Added

- Motor puro de equidad con restricciones duras por año/curso, balance F/M proporcional, distribución de personas no binaries y overflow de capacidad.
- Carga del estado desde Prisma y tests unitarios del motor (8 casos).

### Added

- Formulario público de inscripción con propuestas disponibles por perfil y selección de 3 opciones.
- API de inscripción transaccional con revalidación de cupos, duplicados y alternativas ante carreras.
- Tests de integración de inscripción atómica y validación Zod (4 casos).

### Added

- Panel docente protegido con contraseña, tablas por propuesta y curso, métricas de equidad y exportación CSV.
- Botón de sincronización manual con indicador de estado (integración de Sheets en el siguiente hito).

### Added

- Módulo de Google Sheets con service account, hojas `Resumen`, por propuesta, `Inscripciones` y `Métricas`, nombres sanitizados y sincronización idempotente con un reintento.
- Sync automática con debounce de 30 s, sin bloquear la inscripción cuando falla.
- Tests mockeados del payload y de la sincronización (5 casos).
- Guía de configuración, estructura y troubleshooting de Google Sheets en el README.

### Added

- README final con instalación, variables, seed, algoritmo y fórmulas, panel docente, Sheets, privacidad de género y flujo de contribución.
- Override de parámetros del motor desde variables de entorno.

### Added

- Eliminación de inscripciones desde el panel docente: una fila o toda la tabla de la propuesta filtrada, con confirmación en la UI y endpoints `DELETE` protegidos por la cookie docente.
- Los borrados conservan al estudiante con sus otras inscripciones y reprograman la sync con Google Sheets sin bloquear la respuesta.
- Tests de integración del borrado individual y masivo, y tests de autorización, validación y reprogramación de sync en las rutas (8 casos nuevos).

### Removed

- `.env.example` del repositorio. La configuración necesaria se documenta en la tabla de variables del README; `DATABASE_URL` debe proveerse desde el entorno.

### Changed

- Las 14 propuestas del seed se reemplazan por las reales del Foro 2026; el `upsert` actualiza título y descripción sin duplicar ni perder inscripciones.
- Prisma pasa de SQLite a PostgreSQL para producción y usa `DATABASE_URL_POOLED` en runtime, con `DATABASE_URL` como fallback.
- El seed ahora es idempotente: usa `upsert` con claves estables y no borra datos existentes.
- Los tests de integración usan un schema SQLite aislado (`prisma/schema.test.prisma`) para seguir corriendo sin una base Postgres.
- Nuevo script `db:seed`; `seed` queda como alias y `setup` usa `db:seed`.
- README con el flujo de deploy, migración y seed contra Prisma Postgres en Vercel.

### Changed

- La asignación de turnos ahora es por orden de llegada: se llena el turno 1 y solo se avanza al 2 (y luego al 3) cuando se llena el cupo del curso o del género.
- Cupo por curso+propuesta+turno: 4 estudiantes (6 en `3°A` y `3°B`), sin tope por año ni overflow.
- Cupo por género binario: 50/50 dentro de cada turno (2, o 3 en `3°A`/`3°B`). `No binario` y `Prefiero no decir` comparten el cupo total.
- La inscripción usa una transacción `Serializable` en PostgreSQL para que los envíos simultáneos no sobrellenen un turno.
- El motor deja de balancear carga y género por puntaje; el orden de preferencia es siempre el turno más temprano disponible.
- Tests del motor y de rotación adaptados a los nuevos cupos y a la demanda balanceada por género.
