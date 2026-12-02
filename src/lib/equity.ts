/**
 * Motor puro de asignación de turnos. No depende de Prisma ni de la UI: recibe
 * un estado inmutable y devuelve decisiones. La API y los tests usan
 * exactamente la misma lógica, así no puede divergir "lo que se ofrece" de "lo
 * que se asigna".
 *
 * Reglas:
 *  - El orden de llegada manda: se completa el turno 1 y solo se pasa al 2
 *    (y después al 3) cuando el cupo del curso o del género está lleno.
 *  - Cupo por curso + propuesta + turno: 4 (6 en 3°A y 3°B). El total de los
 *    tres turnos es 12 (18 en 3°A y 3°B).
 *  - Cupo por género binario: la mitad del cupo del turno (50/50). "No
 *    binario" y "Prefiero no decir" no tienen cupo propio: ocupan lugares del
 *    cupo total.
 *  - No hay tope por año: el año ya está determinado por el curso.
 *  - El índice del grupo (1, 2 o 3) es el turno de rotación. Cada estudiante
 *    conserva una propuesta en el turno 1, otra en el 2 y otra en el 3.
 */

import {
  DEFAULT_EQUITY_CONFIG,
  GENDERS,
  genderSlotCapacityForCourse,
  slotCapacityForCourse,
  type EquityConfig,
  type Gender,
} from "./config";

export interface GroupInfo {
  id: number;
  proposalId: number;
  index: number;
}

export interface EnrollmentInfo {
  groupId: number;
  proposalId: number;
  courseId: string;
  gender: Gender;
}

export interface EquityState {
  groups: GroupInfo[];
  enrollments: EnrollmentInfo[];
  /** Cantidad total de estudiantes por curso. También lista los cursos. */
  courseSizes: Record<string, number>;
  /** Distribución de género del padrón; se conserva para métricas futuras. */
  courseGenders: Record<string, Record<Gender, number>>;
}

export interface Profile {
  courseId: string;
  gender: Gender;
  /** Se conserva para trazabilidad; la asignación ya no lo usa para desempatar. */
  studentKey?: string | number;
}

export interface Evaluation {
  viable: boolean;
  reason?: "slot_full" | "gender_full";
}

const isBinaryGender = (gender: Gender) =>
  gender === "Femenino" || gender === "Masculino";

interface SlotCounts {
  total: number;
  Femenino: number;
  Masculino: number;
  "No binario": number;
  "Prefiero no decir": number;
}

function emptyCounts(): SlotCounts {
  return {
    total: 0,
    Femenino: 0,
    Masculino: 0,
    "No binario": 0,
    "Prefiero no decir": 0,
  };
}

function countBy(
  state: EquityState,
  predicate: (enrollment: EnrollmentInfo) => boolean,
): SlotCounts {
  const counts = emptyCounts();
  for (const enrollment of state.enrollments) {
    if (!predicate(enrollment)) continue;
    counts.total++;
    counts[enrollment.gender]++;
  }
  return counts;
}

/**
 * Evalúa si un grupo puede recibir al perfil. Es la ÚNICA fuente de verdad
 * usada tanto por `propuestasDisponibles` como por `elegirGrupo` y
 * `asignarTurnos`.
 *
 * No hay puntaje: el orden de preferencia es simplemente el índice del turno
 * (1, 2, 3). Un grupo solo deja de ser viable cuando se llena el cupo total
 * del curso o el cupo de su género binario.
 */
export function evaluarGrupo(
  state: EquityState,
  group: GroupInfo,
  profile: Profile,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): Evaluation {
  const capacity = slotCapacityForCourse(profile.courseId, config);
  const genderCapacity = genderSlotCapacityForCourse(profile.courseId, config);
  const slot = countBy(
    state,
    (e) => e.groupId === group.id && e.courseId === profile.courseId,
  );

  if (slot.total >= capacity) {
    return { viable: false, reason: "slot_full" };
  }

  if (isBinaryGender(profile.gender) && slot[profile.gender] >= genderCapacity) {
    return { viable: false, reason: "gender_full" };
  }

  // "No binario" y "Prefiero no decir" no tienen tope propio: solo compiten
  // por el cupo total del turno.
  return { viable: true };
}

/**
 * Elige el primer turno viable de una propuesta: 1, luego 2 y luego 3. Así el
 * turno más temprano se llena primero y solo se avanza cuando ya no entra.
 */
export function elegirGrupo(
  state: EquityState,
  profile: Profile,
  proposalId: number,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): GroupInfo | null {
  const groups = state.groups
    .filter((group) => group.proposalId === proposalId)
    .sort((a, b) => a.index - b.index);

  for (const group of groups) {
    if (evaluarGrupo(state, group, profile, config).viable) return group;
  }

  return null;
}

export interface TurnAssignment {
  proposalId: number;
  group: GroupInfo;
}

/**
 * Asigna las propuestas elegidas a turnos distintos (uno por grupo 1, 2 y 3).
 *
 * Recorre las propuestas en el orden en que las eligió el estudiante y prueba
 * los turnos 1, 2 y 3 con backtracking. Devuelve la primera combinación viable,
 * que es la que ubica las primeras propuestas en los turnos más tempranos
 * disponibles. Si no existe ninguna combinación, devuelve `null`.
 */
export function asignarTurnos(
  state: EquityState,
  profile: Profile,
  proposalIds: number[],
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): TurnAssignment[] | null {
  const turns = config.groupsPerProposal;
  if (proposalIds.length !== turns || turns === 0) return null;

  const groupsByProposal = new Map<number, GroupInfo[]>();
  for (const proposalId of proposalIds) {
    groupsByProposal.set(
      proposalId,
      state.groups
        .filter((group) => group.proposalId === proposalId)
        .sort((a, b) => a.index - b.index),
    );
  }

  const usedTurns = new Set<number>();
  const assignment: TurnAssignment[] = [];

  const backtrack = (index: number): boolean => {
    if (index === proposalIds.length) return true;

    const proposalId = proposalIds[index];
    for (const group of groupsByProposal.get(proposalId) ?? []) {
      if (usedTurns.has(group.index)) continue;
      if (!evaluarGrupo(state, group, profile, config).viable) continue;

      usedTurns.add(group.index);
      assignment.push({ proposalId, group });

      if (backtrack(index + 1)) return true;

      assignment.pop();
      usedTurns.delete(group.index);
    }

    return false;
  };

  return backtrack(0) ? [...assignment] : null;
}

/** Una propuesta se ofrece si AL MENOS un grupo acepta al perfil. */
export function puedeAceptar(
  state: EquityState,
  profile: Profile,
  proposalId: number,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): boolean {
  return elegirGrupo(state, profile, proposalId, config) !== null;
}

/** Propuestas disponibles para este perfil, en orden de id. */
export function propuestasDisponibles(
  state: EquityState,
  profile: Profile,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): number[] {
  const ids = [...new Set(state.groups.map((g) => g.proposalId))].sort((a, b) => a - b);
  return ids.filter((id) => puedeAceptar(state, profile, id, config));
}

/** Una propuesta está completa cuando todos sus slots de curso están llenos. */
export function propuestaCompleta(
  state: EquityState,
  proposalId: number,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): boolean {
  const groups = state.groups.filter((g) => g.proposalId === proposalId);
  if (groups.length === 0) return true;

  return groups.every((group) =>
    Object.keys(state.courseSizes).every(
      (courseId) =>
        countBy(state, (e) => e.groupId === group.id && e.courseId === courseId).total >=
        slotCapacityForCourse(courseId, config),
    ),
  );
}

/** Helper para tests y simulaciones: muta el estado devolviendo el grupo elegido. */
export function asignarSimulado(
  state: EquityState,
  profile: Profile,
  proposalId: number,
  config: EquityConfig = DEFAULT_EQUITY_CONFIG,
): GroupInfo | null {
  const group = elegirGrupo(state, profile, proposalId, config);
  if (!group) return null;
  state.enrollments.push({
    groupId: group.id,
    proposalId,
    courseId: profile.courseId,
    gender: profile.gender,
  });
  return group;
}

/** Arma un estado mínimo para tests (1 propuesta, 3 grupos, cursos pretendidos). */
export function makeTestState(options: {
  courseSizes: Record<string, number>;
  courseGenders: Record<string, Record<Gender, number>>;
  proposalIds?: number[];
  config?: EquityConfig;
}): EquityState {
  const config = options.config ?? DEFAULT_EQUITY_CONFIG;
  const groups: GroupInfo[] = [];
  const proposalIds =
    options.proposalIds ??
    Array.from({ length: config.proposalCount }, (_, index) => index + 1);
  for (const proposalId of proposalIds) {
    for (let index = 1; index <= config.groupsPerProposal; index++) {
      groups.push({ id: groups.length + 1, proposalId, index });
    }
  }
  return {
    groups,
    enrollments: [],
    courseSizes: options.courseSizes,
    courseGenders: options.courseGenders,
  };
}

export function emptyGenderCounts(): Record<Gender, number> {
  return Object.fromEntries(GENDERS.map((g) => [g, 0])) as Record<Gender, number>;
}
