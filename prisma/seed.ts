import { crearClientePrisma } from "../src/lib/db";
import {
  COURSES,
  DEFAULT_EQUITY_CONFIG,
  PREVIOUS_SEED_COURSE_SIZES,
  SEED_COURSE_SIZES,
  TOTAL_STUDENTS,
} from "../src/lib/config";
import {
  SEED_PROPOSALS,
  buildGenderPlan,
} from "../src/lib/seed-data";
import {
  expectedSeedNameKeys,
  seedPreferredName,
  seedStudentName,
} from "../src/lib/seed-students";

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
      const { firstName, lastName, nameKey } = seedStudentName(globalIndex, courseId);
      const preferredName = seedPreferredName(globalIndex);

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
        // Los estudiantes del seed son andamiaje: si cambió el plan de
        // género, actualizamos el dato para que la equidad use el correcto.
        update: { gender: genders[i], preferredName },
      });
      globalIndex++;
    }
  }

  // Al cambiar los tamaños de curso, los nombres generados se corren de lugar.
  // Borramos solo los estudiantes del seed anterior que ya no corresponden y
  // que no tienen ninguna inscripción, para no tocar datos reales.
  const currentKeys = expectedSeedNameKeys(SEED_COURSE_SIZES);
  const previousKeys = expectedSeedNameKeys(PREVIOUS_SEED_COURSE_SIZES);
  const obsolete = [...previousKeys].filter((key) => !currentKeys.has(key));
  if (obsolete.length > 0) {
    const deleted = await prisma.student.deleteMany({
      where: { nameKey: { in: obsolete }, enrollments: { none: {} } },
    });
    if (deleted.count > 0) {
      console.log(
        `Seed: ${deleted.count} estudiantes viejos sin inscripciones eliminados.`,
      );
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
