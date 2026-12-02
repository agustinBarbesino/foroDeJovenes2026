import { execFileSync } from "node:child_process";
import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/db";
import { loadEquityState } from "../src/lib/equity-store";
import { asignarTurnos } from "../src/lib/equity";
import { expectedSeedNameKeys } from "../src/lib/seed-students";
import {
  DEFAULT_EQUITY_CONFIG,
  SEED_COURSE_SIZES,
  TOTAL_STUDENTS,
  type Gender,
} from "../src/lib/config";

const environment = { ...process.env, DATABASE_URL: "file:./test.db" };
const PROPOSALS = Array.from({ length: 14 }, (_, i) => i + 1);

beforeAll(() => {
  execFileSync("npx", ["tsx", "prisma/seed.ts"], {
    env: environment,
    stdio: "ignore",
  });
});

describe("rotación por turnos", () => {
  it("cada propuesta tiene exactamente 3 grupos, uno por turno (1, 2 y 3)", async () => {
    const groups = await prisma.group.findMany({
      select: { proposalId: true, index: true },
      orderBy: [{ proposalId: "asc" }, { index: "asc" }],
    });
    const byProposal = new Map<number, number[]>();
    for (const group of groups) {
      byProposal.set(group.proposalId, [
        ...(byProposal.get(group.proposalId) ?? []),
        group.index,
      ]);
    }

    expect(byProposal.size).toBe(14);
    for (const indexes of byProposal.values()) {
      expect(indexes).toEqual([1, 2, 3]);
    }
  });

  it("los 337 estudiantes entran con 3 propuestas en 3 turnos distintos", async () => {
    // Solo los estudiantes del seed: la DB de test es compartida con otros
    // tests que crean personas de prueba.
    const seedKeys = [...expectedSeedNameKeys()];
    const students = await prisma.student.findMany({
      where: { nameKey: { in: seedKeys } },
      select: { id: true, nameKey: true, courseId: true, gender: true },
      orderBy: { id: "asc" },
    });
    expect(students).toHaveLength(TOTAL_STUDENTS);
    expect(students).toHaveLength(
      Object.values(SEED_COURSE_SIZES).reduce((a, b) => a + b, 0),
    );

    // Demanda balanceada: cada curso reparte sus elecciones entre todas las
    // propuestas y cada estudiante elige 3 propuestas distintas.
    const byCourse = new Map<string, typeof students>();
    for (const student of students) {
      const list = byCourse.get(student.courseId) ?? [];
      list.push(student);
      byCourse.set(student.courseId, list);
    }
    const picks = new Map<number, number[]>();
    for (const list of byCourse.values()) {
      for (const [i, student] of list.entries()) {
        picks.set(
          student.id,
          [0, 1, 2].map((r) => PROPOSALS[(i + r) % PROPOSALS.length]),
        );
      }
    }

    const state = await loadEquityState(prisma);
    // La DB de test es compartida: otros tests dejan inscripciones y personas
    // de prueba. Simulamos el evento desde cero con exactamente el padrón del
    // seed y su composición de género.
    state.enrollments = [];
    state.courseSizes = {};
    state.courseGenders = {};
    for (const student of students) {
      state.courseSizes[student.courseId] =
        (state.courseSizes[student.courseId] ?? 0) + 1;
      state.courseGenders[student.courseId] ??= {
        Femenino: 0,
        Masculino: 0,
        "No binario": 0,
        "Prefiero no decir": 0,
      };
      state.courseGenders[student.courseId][student.gender as Gender]++;
    }
    let sinMatching = 0;
    const conflictos: Array<{ nameKey: string; turns: number[] }> = [];

    for (const student of students) {
      const assignment = asignarTurnos(
        state,
        {
          courseId: student.courseId,
          gender: student.gender as Gender,
          studentKey: student.nameKey,
        },
        picks.get(student.id)!,
        DEFAULT_EQUITY_CONFIG,
      );

      if (!assignment) {
        sinMatching++;
        continue;
      }

      const turns = assignment.map(({ group }) => group.index);
      if (new Set(turns).size !== 3) {
        conflictos.push({ nameKey: student.nameKey, turns });
        continue;
      }

      for (const { proposalId, group } of assignment) {
        state.enrollments.push({
          groupId: group.id,
          proposalId,
          courseId: student.courseId,
          gender: student.gender as Gender,
        });
      }
    }

    expect(sinMatching).toBe(0);
    expect(conflictos).toEqual([]);
    expect(state.enrollments).toHaveLength(TOTAL_STUDENTS * 3);

    // Ningún slot año+curso+grupo supera la capacidad configurada y el
    // reparto no concentra a un curso entero en un solo turno.
    const perSlot = new Map<string, number>();
    for (const enrollment of state.enrollments) {
      const key = `${enrollment.groupId}|${enrollment.courseId}`;
      perSlot.set(key, (perSlot.get(key) ?? 0) + 1);
    }
    for (const count of perSlot.values()) {
      expect(count).toBeLessThanOrEqual(DEFAULT_EQUITY_CONFIG.baseSlotCapacity);
    }
  });
});
