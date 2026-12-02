import { describe, expect, it } from "vitest";
import {
  COURSE_IDS,
  genderSlotCapacityForCourse,
  slotCapacityForCourse,
  type Gender,
} from "../src/lib/config";
import {
  asignarSimulado,
  asignarTurnos,
  elegirGrupo,
  emptyGenderCounts,
  makeTestState,
  propuestaCompleta,
  puedeAceptar,
  type EquityState,
  type Profile,
} from "../src/lib/equity";

function counts(
  F: number,
  M: number,
  NB = 0,
  PND = 0,
): Record<Gender, number> {
  const result = emptyGenderCounts();
  result.Femenino = F;
  result.Masculino = M;
  result["No binario"] = NB;
  result["Prefiero no decir"] = PND;
  return result;
}

function stateFor(
  courseId: string,
  size: number,
  genders: Record<Gender, number>,
  proposalIds = [1, 2, 3],
): EquityState {
  return makeTestState({
    courseSizes: { [courseId]: size },
    courseGenders: { [courseId]: genders },
    proposalIds,
  });
}

function enroll(
  state: EquityState,
  courseId: string,
  gender: Gender,
  proposalId = 1,
  key = `${courseId}:${gender}:${state.enrollments.length}`,
) {
  return asignarSimulado(state, { courseId, gender, studentKey: key }, proposalId);
}

function groupOf(state: EquityState, proposalId: number, index: number) {
  return state.groups.find((g) => g.proposalId === proposalId && g.index === index)!;
}

function turnOf(state: EquityState, assignment: ReturnType<typeof asignarTurnos>) {
  return assignment?.map(({ proposalId, group }) => `${proposalId}:${group.index}`);
}

describe("turnos por orden de llegada", () => {
  it("llena el turno 1 y solo pasa al 2 cuando el cupo del curso está lleno", () => {
    const state = stateFor("1°A", 20, counts(10, 10));

    for (let i = 0; i < 2; i++) {
      expect(enroll(state, "1°A", "Femenino", 1, `f${i}`)?.index).toBe(1);
      expect(enroll(state, "1°A", "Masculino", 1, `m${i}`)?.index).toBe(1);
    }

    // El turno 1 ya tiene 4: el siguiente va al turno 2.
    expect(enroll(state, "1°A", "Femenino", 1, "f2")?.index).toBe(2);
    expect(enroll(state, "1°A", "Masculino", 1, "m2")?.index).toBe(2);
  });

  it("pasa al siguiente turno cuando se llena el cupo de género aunque quede lugar total", () => {
    const state = stateFor("1°A", 20, counts(10, 10));

    expect(enroll(state, "1°A", "Femenino", 1, "f1")?.index).toBe(1);
    expect(enroll(state, "1°A", "Femenino", 1, "f2")?.index).toBe(1);
    expect(enroll(state, "1°A", "Masculino", 1, "m1")?.index).toBe(1);

    // El turno 1 tiene 3/4 lugares, pero ya hay 2 Femenino: la tercera va al 2.
    expect(enroll(state, "1°A", "Femenino", 1, "f3")?.index).toBe(2);

    // Un Masculino todavía entra en el lugar libre del turno 1.
    expect(enroll(state, "1°A", "Masculino", 1, "m2")?.index).toBe(1);
    expect(enroll(state, "1°A", "Masculino", 1, "m3")?.index).toBe(2);
  });

  it("en 3°A y 3°B el cupo es 6 por turno y 3 por género binario", () => {
    expect(slotCapacityForCourse("3°A")).toBe(6);
    expect(slotCapacityForCourse("3°B")).toBe(6);
    expect(genderSlotCapacityForCourse("3°A")).toBe(3);
    expect(genderSlotCapacityForCourse("3°B")).toBe(3);

    const state = stateFor("3°A", 38, counts(21, 16, 1));
    for (let i = 0; i < 3; i++) {
      expect(enroll(state, "3°A", "Femenino", 1, `f${i}`)?.index).toBe(1);
      expect(enroll(state, "3°A", "Masculino", 1, `m${i}`)?.index).toBe(1);
    }
    // 6 en el turno 1: la siguiente persona va al turno 2.
    expect(enroll(state, "3°A", "Femenino", 1, "f3")?.index).toBe(2);
  });

  it("no aplica tope por año: dos cursos del mismo año pueden llenar el mismo turno", () => {
    const state = makeTestState({
      courseSizes: { "3°A": 38, "3°B": 38 },
      courseGenders: { "3°A": counts(21, 16, 1), "3°B": counts(17, 20, 0, 1) },
      proposalIds: [1, 2, 3],
    });

    for (const courseId of ["3°A", "3°B"]) {
      for (let i = 0; i < 3; i++) {
        expect(enroll(state, courseId, "Femenino", 1, `${courseId}-f${i}`)?.index).toBe(1);
        expect(enroll(state, courseId, "Masculino", 1, `${courseId}-m${i}`)?.index).toBe(1);
      }
    }

    const turnOne = state.enrollments.filter(
      (e) => e.groupId === groupOf(state, 1, 1).id,
    );
    expect(turnOne).toHaveLength(12);
  });

  it("No binario y Prefiero no decir no tienen tope propio: usan el cupo total", () => {
    const state = stateFor("1°A", 20, counts(10, 10, 5, 5));

    expect(enroll(state, "1°A", "No binario", 1, "nb1")?.index).toBe(1);
    expect(enroll(state, "1°A", "Prefiero no decir", 1, "pnd1")?.index).toBe(1);
    expect(enroll(state, "1°A", "Femenino", 1, "f1")?.index).toBe(1);
    expect(enroll(state, "1°A", "Masculino", 1, "m1")?.index).toBe(1);

    // El turno 1 llegó a 4: la siguiente persona va al 2.
    expect(enroll(state, "1°A", "No binario", 1, "nb2")?.index).toBe(2);
  });
});

describe("asignación de las 3 propuestas en turnos distintos", () => {
  it("usa 1, 2 y 3 en el orden en que se eligieron las propuestas", () => {
    const state = stateFor("1°A", 20, counts(10, 10));
    const profile: Profile = { courseId: "1°A", gender: "Femenino", studentKey: "a" };

    expect(turnOf(state, asignarTurnos(state, profile, [3, 1, 2]))).toEqual([
      "3:1",
      "1:2",
      "2:3",
    ]);
    expect(turnOf(state, asignarTurnos(state, profile, [2, 3, 1]))).toEqual([
      "2:1",
      "3:2",
      "1:3",
    ]);
  });

  it("prefiere el turno más temprano disponible para cada propuesta", () => {
    const state = stateFor("1°A", 20, counts(10, 10));
    const profile: Profile = { courseId: "1°A", gender: "Femenino", studentKey: "a" };

    // Llenamos el turno 1 de la propuesta 1.
    for (let i = 0; i < 2; i++) {
      enroll(state, "1°A", "Femenino", 1, `f${i}`);
      enroll(state, "1°A", "Masculino", 1, `m${i}`);
    }

    expect(turnOf(state, asignarTurnos(state, profile, [1, 2, 3]))).toEqual([
      "1:2",
      "2:1",
      "3:3",
    ]);
  });

  it("devuelve null si las 3 propuestas no pueden ocupar 3 turnos distintos", () => {
    const state = stateFor("1°A", 20, counts(10, 10));
    const profile: Profile = { courseId: "1°A", gender: "Femenino", studentKey: "a" };

    // Dejamos solo el turno 3 libre en las tres propuestas.
    for (const proposalId of [1, 2, 3]) {
      for (const index of [1, 2]) {
        const group = groupOf(state, proposalId, index);
        for (const gender of ["Femenino", "Masculino"] as Gender[]) {
          for (let i = 0; i < 2; i++) {
            state.enrollments.push({
              groupId: group.id,
              proposalId,
              courseId: "1°A",
              gender,
            });
          }
        }
      }
    }

    expect(asignarTurnos(state, profile, [1, 2, 3])).toBeNull();
  });
});

describe("disponibilidad y propuesta completa", () => {
  it("no ofrece una propuesta si el cupo de género está lleno en los 3 turnos", () => {
    const state = stateFor("1°A", 20, counts(10, 10));

    for (const index of [1, 2, 3]) {
      const group = groupOf(state, 1, index);
      for (let i = 0; i < 2; i++) {
        state.enrollments.push({
          groupId: group.id,
          proposalId: 1,
          courseId: "1°A",
          gender: "Femenino",
        });
      }
    }

    expect(puedeAceptar(state, { courseId: "1°A", gender: "Femenino" }, 1)).toBe(false);
    expect(puedeAceptar(state, { courseId: "1°A", gender: "Masculino" }, 1)).toBe(true);
    expect(elegirGrupo(state, { courseId: "1°A", gender: "Femenino" }, 1)).toBeNull();
  });

  it("marca una propuesta como completa cuando todos sus slots de curso están llenos", () => {
    const state = stateFor("1°A", 20, counts(10, 10));

    for (const index of [1, 2, 3]) {
      const group = groupOf(state, 1, index);
      for (const gender of ["Femenino", "Masculino"] as Gender[]) {
        for (let i = 0; i < 2; i++) {
          state.enrollments.push({
            groupId: group.id,
            proposalId: 1,
            courseId: "1°A",
            gender,
          });
        }
      }
    }

    expect(propuestaCompleta(state, 1)).toBe(true);
    expect(puedeAceptar(state, { courseId: "1°A", gender: "Femenino" }, 1)).toBe(false);
    expect(puedeAceptar(state, { courseId: "1°A", gender: "Masculino" }, 1)).toBe(false);
  });

  it("con los cursos reales los cupos son 4 y 6, sin overflow", () => {
    for (const courseId of COURSE_IDS) {
      const expected = courseId === "3°A" || courseId === "3°B" ? 6 : 4;
      expect(slotCapacityForCourse(courseId)).toBe(expected);
      expect(genderSlotCapacityForCourse(courseId)).toBe(expected / 2);
    }
  });
});
