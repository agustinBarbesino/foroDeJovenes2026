import { crearClientePrisma } from "../src/lib/db";
import {
  COURSES,
  DEFAULT_EQUITY_CONFIG,
  SEED_COURSE_SIZES,
  TOTAL_STUDENTS,
} from "../src/lib/config";
import {
  SEED_PROPOSALS,
  buildGenderPlan,
} from "../src/lib/seed-data";

// El seed corre contra la conexión directa, no la pooled.
const prisma = crearClientePrisma({ pooled: false });

/** PRNG determinista: el seed siempre genera los mismos estudiantes. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

async function main() {
  const random = mulberry32(2026);

  // Idempotente: si los datos ya existen, no se duplican ni se pisan.
  for (const course of COURSES) {
    await prisma.course.upsert({
      where: { id: course.id },
      create: {
        id: course.id,
        year: course.year,
        label: course.label,
      },
      update: {},
    });
  }

  for (const proposal of SEED_PROPOSALS) {
    await prisma.proposal.upsert({
      where: { id: proposal.id },
      create: proposal,
      // Actualiza título y descripción si la propuesta ya existía con datos viejos.
      update: {
        title: proposal.title,
        description: proposal.description,
      },
    });
  }

  for (const proposal of SEED_PROPOSALS) {
    for (let index = 1; index <= DEFAULT_EQUITY_CONFIG.groupsPerProposal; index++) {
      await prisma.group.upsert({
        where: { proposalId_index: { proposalId: proposal.id, index } },
        create: { proposalId: proposal.id, index },
        update: {},
      });
    }
  }

  const genderPlan = buildGenderPlan(random);
  let globalIndex = 0;

  for (const [courseId, size] of Object.entries(SEED_COURSE_SIZES)) {
    const genders = genderPlan[courseId];
    for (let i = 0; i < size; i++) {
      const firstName = FIRST_NAMES[globalIndex % FIRST_NAMES.length];
      const lastName =
        LAST_NAMES[Math.floor(globalIndex / FIRST_NAMES.length) % LAST_NAMES.length];
      const preferredName =
        globalIndex % 53 === 0
          ? PREFERRED_NAMES[globalIndex % PREFERRED_NAMES.length]
          : null;
      const nameKey = `${firstName}|${lastName}|${courseId}`.toLocaleLowerCase("es-AR");

      await prisma.student.upsert({
        where: { nameKey },
        create: {
          firstName,
          lastName,
          nameKey,
          preferredName,
          gender: genders[i],
          courseId,
        },
        update: {},
      });
      globalIndex++;
    }
  }

  await prisma.setting.upsert({
    where: { key: "equityConfig" },
    create: {
      key: "equityConfig",
      value: JSON.stringify(DEFAULT_EQUITY_CONFIG),
    },
    update: { value: JSON.stringify(DEFAULT_EQUITY_CONFIG) },
  });

  await prisma.syncStatus.upsert({
    where: { id: 1 },
    create: { id: 1, status: "never" },
    update: { status: "never", lastError: null },
  });

  const [courses, proposalsCount, groups, students] = await Promise.all([
    prisma.course.count(),
    prisma.proposal.count(),
    prisma.group.count(),
    prisma.student.count(),
  ]);

  console.log(
    `Seed listo: ${courses} cursos, ${proposalsCount} propuestas, ${groups} grupos y ${students} estudiantes.`,
  );
  if (students < TOTAL_STUDENTS) {
    throw new Error(
      `Faltan estudiantes del seed: se esperaban al menos ${TOTAL_STUDENTS}, hay ${students}.`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
