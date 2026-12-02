/**
 * Generación determinista de los estudiantes del seed. Vive fuera de
 * `prisma/seed.ts` para que los tests puedan reconstruir exactamente qué
 * registros crea el seed sin ejecutar el script ni depender de los ids.
 */

import { SEED_COURSE_SIZES } from "./config";

const FIRST_NAMES = [
  "Sofía", "Lucía", "Martina", "Camila", "Valentina", "Julieta", "Emma", "María",
  "Agustina", "Paula", "Lara", "Mía", "Aurora", "Clara", "Zoe", "Ana",
  "Elena", "Iris", "Noa", "Mila", "Renata", "Alma", "Vera", "Nina",
  "Lía", "Antonella", "Guadalupe", "Milagros", "Florencia", "Candela", "Daiana", "Ludmila",
  "Sabrina", "Tatiana", "Vanesa", "Romina", "Silvina", "Natalia", "Brenda", "Cinthia",
];

const LAST_NAMES = [
  "García", "Rodríguez", "González", "Fernández", "López", "Martínez", "Sánchez", "Pérez",
  "Gómez", "Martín", "Jiménez", "Ruiz", "Hernández", "Díaz", "Moreno", "Álvarez",
  "Romero", "Navarro", "Torres", "Domínguez", "Vázquez", "Ríos", "Mendes", "Costa",
  "Silva", "Ferreyra", "Acosta", "Medina", "Barrios", "Ortiz", "Benítez", "Sosa",
  "Castillo", "Ramírez", "Flores", "Peralta", "Aguirre", "Rojas", "Núñez", "Luna",
];

const PREFERRED_NAMES = ["Luchi", "Nachi", "Vero", "Cami", "Juli", "Toto", "Nina"];

/** Nombre determinista del estudiante según su posición global en el seed. */
export function seedStudentName(globalIndex: number, courseId: string) {
  const firstName = FIRST_NAMES[globalIndex % FIRST_NAMES.length];
  const lastName =
    LAST_NAMES[Math.floor(globalIndex / FIRST_NAMES.length) % LAST_NAMES.length];
  return {
    firstName,
    lastName,
    nameKey: `${firstName}|${lastName}|${courseId}`.toLocaleLowerCase("es-AR"),
  };
}

/** Nombre autopercibido del seed, o `null` si esa persona no tiene uno. */
export function seedPreferredName(globalIndex: number): string | null {
  return globalIndex % 53 === 0
    ? PREFERRED_NAMES[globalIndex % PREFERRED_NAMES.length]
    : null;
}

/** Todos los nameKey que generaría el seed para un mapa de tamaños. */
export function expectedSeedNameKeys(
  sizes: Record<string, number> = SEED_COURSE_SIZES,
): Set<string> {
  const keys = new Set<string>();
  let globalIndex = 0;
  for (const [courseId, size] of Object.entries(sizes)) {
    for (let i = 0; i < size; i++) {
      keys.add(seedStudentName(globalIndex, courseId).nameKey);
      globalIndex++;
    }
  }
  return keys;
}
