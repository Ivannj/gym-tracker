import type {
  Exercise,
  Muscle,
  SetEntry,
  SetPhase,
  WorkoutSession,
  WorkoutTemplate,
} from './types';

/** Peso total movido en la fase principal de una serie (suma ambas mancuernas si aplica). */
export function mainLoadKg(set: Pick<SetEntry, 'weightKg' | 'weightLeftKg' | 'weightRightKg'>, perHand: boolean): number {
  if (set.weightLeftKg != null || set.weightRightKg != null) {
    return (set.weightLeftKg ?? 0) + (set.weightRightKg ?? 0);
  }
  const w = set.weightKg ?? 0;
  return perHand ? w * 2 : w;
}

/** ¿La serie cuenta para estadísticas? Confirmada, no borrada y no de calentamiento. */
export function isWorkingSet(set: SetEntry): boolean {
  return set.completedAt != null && set.deletedAt == null && !set.isWarmup && (set.reps ?? 0) > 0;
}

/**
 * Volumen de una serie = Σ kg × reps de todas sus fases.
 * Una drop set o rest-pause es UNA serie: sus fases suman volumen pero no cuentan como series.
 */
export function setVolume(set: SetEntry, phases: SetPhase[], perHand: boolean): number {
  if (!isWorkingSet(set)) return 0;
  let v = mainLoadKg(set, perHand) * (set.reps ?? 0);
  for (const p of phases) {
    if (p.deletedAt != null || p.setId !== set.id) continue;
    v += (perHand ? p.weightKg * 2 : p.weightKg) * p.reps;
  }
  return v;
}

export interface VolumeInput {
  sets: SetEntry[];
  phases: SetPhase[];
  exercises: Map<string, Exercise>;
}

function phasesBySet(phases: SetPhase[]): Map<string, SetPhase[]> {
  const m = new Map<string, SetPhase[]>();
  for (const p of phases) {
    if (p.deletedAt) continue;
    const arr = m.get(p.setId) ?? [];
    arr.push(p);
    m.set(p.setId, arr);
  }
  return m;
}

export function totalVolume({ sets, phases, exercises }: VolumeInput): number {
  const byS = phasesBySet(phases);
  return sets.reduce((acc, s) => acc + setVolume(s, byS.get(s.id) ?? [], exercises.get(s.exerciseId)?.perHand ?? false), 0);
}

export function workingSetCount(sets: SetEntry[]): number {
  return sets.filter(isWorkingSet).length;
}

/** Volumen asignado a los músculos principales del ejercicio realizado. */
export function volumeByMuscle({ sets, phases, exercises }: VolumeInput): Map<Muscle, number> {
  const byS = phasesBySet(phases);
  const out = new Map<Muscle, number>();
  for (const s of sets) {
    const ex = exercises.get(s.exerciseId);
    if (!ex) continue;
    const v = setVolume(s, byS.get(s.id) ?? [], ex.perHand);
    if (v <= 0) continue;
    for (const m of ex.primaryMuscles) out.set(m, (out.get(m) ?? 0) + v);
  }
  return out;
}

export function setsByMuscle(sets: SetEntry[], exercises: Map<string, Exercise>): Map<Muscle, number> {
  const out = new Map<Muscle, number>();
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const ex = exercises.get(s.exerciseId);
    if (!ex) continue;
    for (const m of ex.primaryMuscles) out.set(m, (out.get(m) ?? 0) + 1);
  }
  return out;
}

/** Peso por mancuerna o de la máquina, tal como se apunta (para mostrar y comparar marcas). */
export function displayWeight(set: Pick<SetEntry, 'weightKg' | 'weightLeftKg' | 'weightRightKg'>): number {
  if (set.weightLeftKg != null || set.weightRightKg != null) {
    return Math.max(set.weightLeftKg ?? 0, set.weightRightKg ?? 0);
  }
  return set.weightKg ?? 0;
}

export interface BestMark {
  weightKg: number;
  reps: number;
  date: string;
  sessionId: string;
}

/**
 * Mejor marca de un ejercicio: mayor peso en la fase principal (con más reps a igualdad de peso).
 * Las fases de drop set no cuentan como marca. Recibe series de UN solo ejercicio.
 */
export function bestMark(sets: SetEntry[]): BestMark | null {
  let best: BestMark | null = null;
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const w = displayWeight(s);
    const r = s.reps ?? 0;
    if (!best || w > best.weightKg || (w === best.weightKg && r > best.reps)) {
      best = { weightKg: w, reps: r, date: s.completedAt!, sessionId: s.sessionId };
    }
  }
  return best;
}

export function maxReps(sets: SetEntry[]): number {
  return sets.filter(isWorkingSet).reduce((m, s) => Math.max(m, s.reps ?? 0), 0);
}

export interface SessionPerformance {
  sessionId: string;
  date: string;
  sets: SetEntry[];
  topWeightKg: number;
  totalReps: number;
}

/** Agrupa las series de un ejercicio por sesión, de la más reciente a la más antigua. */
export function performanceBySession(sets: SetEntry[]): SessionPerformance[] {
  const map = new Map<string, SetEntry[]>();
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const arr = map.get(s.sessionId) ?? [];
    arr.push(s);
    map.set(s.sessionId, arr);
  }
  const out: SessionPerformance[] = [];
  for (const [sessionId, arr] of map) {
    arr.sort((a, b) => a.setNumber - b.setNumber);
    const date = arr.reduce((d, s) => (s.completedAt! < d ? s.completedAt! : d), arr[0].completedAt!);
    out.push({
      sessionId,
      date,
      sets: arr,
      topWeightKg: arr.reduce((m, s) => Math.max(m, displayWeight(s)), 0),
      totalReps: arr.reduce((m, s) => m + (s.reps ?? 0), 0),
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Próximo entrenamiento por secuencia: el siguiente al último completado.
 * Si un día no se entrena, la secuencia no se salta.
 */
export function nextTemplate(
  templates: WorkoutTemplate[],
  sessions: Pick<WorkoutSession, 'templateId' | 'status' | 'startedAt' | 'deletedAt'>[],
): WorkoutTemplate | null {
  const active = templates.filter((t) => !t.archived && !t.deletedAt).sort((a, b) => a.order - b.order);
  if (active.length === 0) return null;
  const last = sessions
    .filter((s) => s.status === 'completed' && !s.deletedAt && s.templateId)
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
  if (!last) return active[0];
  const idx = active.findIndex((t) => t.id === last.templateId);
  if (idx === -1) return active[0];
  return active[(idx + 1) % active.length];
}

export type Period = '7d' | '30d' | '3m' | '6m' | 'all';

export const PERIOD_LABELS: Record<Period, string> = {
  '7d': '7 días',
  '30d': '30 días',
  '3m': '3 meses',
  '6m': '6 meses',
  all: 'Todo',
};

/** Instante de inicio de un periodo (null = todo el historial). */
export function periodStart(period: Period, now: Date = new Date()): Date | null {
  const d = new Date(now);
  switch (period) {
    case '7d':
      d.setDate(d.getDate() - 7);
      return d;
    case '30d':
      d.setDate(d.getDate() - 30);
      return d;
    case '3m':
      d.setMonth(d.getMonth() - 3);
      return d;
    case '6m':
      d.setMonth(d.getMonth() - 6);
      return d;
    case 'all':
      return null;
  }
}

export function sessionDurationMs(s: Pick<WorkoutSession, 'startedAt' | 'endedAt'>): number | null {
  if (!s.endedAt) return null;
  return new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime();
}

export function averageDurationMs(sessions: Pick<WorkoutSession, 'startedAt' | 'endedAt'>[]): number | null {
  const ds = sessions.map(sessionDurationMs).filter((x): x is number => x != null && x > 0);
  if (ds.length === 0) return null;
  return ds.reduce((a, b) => a + b, 0) / ds.length;
}

export function roundKg(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString('es-ES');
}
