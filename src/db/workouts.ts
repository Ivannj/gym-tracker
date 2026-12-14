import Dexie from 'dexie';
import { performanceBySession, type SessionPerformance } from '@/domain/calc';
import type {
  BodyWeightEntry,
  CardioSession,
  CardioType,
  SessionExercise,
  SetEntry,
  SetPhase,
  WorkoutSession,
} from '@/domain/types';
import { nowIso, timeZone, toLocalDate } from '@/lib/dates';
import { db } from './schema';
import { alive, meta, patchRow, putRow, putRows, softDelete } from './repo';

/** Todas las series confirmadas de un ejercicio (realizado), sin borrar. */
export async function setsForExercise(exerciseId: string): Promise<SetEntry[]> {
  const rows = await db.sets
    .where('[exerciseId+completedAt]')
    .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
    .toArray();
  return rows.filter((s) => !s.deletedAt && s.completedAt);
}

/** Última sesión (terminada o en curso, distinta de la actual) en que se hizo este ejercicio. */
export async function lastPerformance(exerciseId: string, excludeSessionId?: string): Promise<SessionPerformance | null> {
  const sets = (await setsForExercise(exerciseId)).filter((s) => s.sessionId !== excludeSessionId);
  return performanceBySession(sets)[0] ?? null;
}

export async function getActiveSession(): Promise<WorkoutSession | undefined> {
  const actives = alive(await db.workoutSessions.where('status').equals('active').toArray());
  return actives.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
}

function draftSet(se: SessionExercise, setNumber: number, prev?: SetEntry, technique = se.target.technique): SetEntry {
  return {
    ...meta(),
    sessionId: se.sessionId,
    sessionExerciseId: se.id,
    exerciseId: se.performedExerciseId,
    setNumber,
    weightKg: prev?.weightKg ?? null,
    weightLeftKg: prev?.weightLeftKg ?? null,
    weightRightKg: prev?.weightRightKg ?? null,
    reps: prev?.reps ?? null,
    rir: null,
    toFailure: false,
    // La técnica de la rutina se aplica en la última serie.
    technique: setNumber === se.target.sets ? technique : 'none',
    isWarmup: false,
    notes: '',
    completedAt: null,
  };
}

async function draftSetsFor(se: SessionExercise): Promise<SetEntry[]> {
  const last = await lastPerformance(se.performedExerciseId, se.sessionId);
  const out: SetEntry[] = [];
  for (let n = 1; n <= se.target.sets; n++) {
    const prev = last?.sets[n - 1] ?? last?.sets[last.sets.length - 1];
    out.push(draftSet(se, n, prev));
  }
  return out;
}

/**
 * Empieza un entrenamiento a partir de una rutina. Si ya hay uno en curso, lo devuelve
 * en lugar de crear otro (evita sesiones duplicadas).
 */
export async function startSession(templateId: string): Promise<WorkoutSession> {
  const existing = await getActiveSession();
  if (existing) return existing;

  const template = await db.workoutTemplates.get(templateId);
  if (!template) throw new Error('Rutina no encontrada');
  const tex = alive(await db.templateExercises.where('templateId').equals(templateId).toArray())
    .filter((t) => !t.archived)
    .sort((a, b) => a.order - b.order);

  const startedAt = nowIso();
  const session: WorkoutSession = {
    ...meta(undefined, startedAt),
    templateId,
    templateName: template.name,
    startedAt,
    endedAt: null,
    localDate: toLocalDate(new Date(startedAt)),
    timeZone: timeZone(),
    status: 'active',
    notes: '',
  };

  const ses: SessionExercise[] = tex.map((t, i) => ({
    ...meta(undefined, startedAt),
    sessionId: session.id,
    order: i,
    templateExerciseId: t.id,
    plannedExerciseId: t.exerciseId,
    performedExerciseId: t.exerciseId,
    isAlternative: false,
    target: {
      sets: t.sets,
      repMin: t.repMin,
      repMax: t.repMax,
      restSeconds: t.restSeconds,
      restMinSeconds: t.restMinSeconds,
      technique: t.technique,
    },
    supersetGroup: t.supersetGroup,
    completed: false,
    notes: t.notes,
  }));

  const sets: SetEntry[] = [];
  for (const se of ses) sets.push(...(await draftSetsFor(se)));

  await db.transaction('rw', [db.workoutSessions, db.sessionExercises, db.sets, db.syncQueue], async () => {
    if (await getActiveSession()) return;
    await putRow('workoutSessions', session);
    await putRows('sessionExercises', ses);
    await putRows('sets', sets);
  });
  return (await getActiveSession()) ?? session;
}

export async function updateSet(setId: string, changes: Partial<SetEntry>) {
  await patchRow<SetEntry>('sets', setId, changes);
}

/** Confirma una serie (o la vuelve a abrir si ya estaba confirmada). */
export async function toggleSetDone(setId: string): Promise<boolean> {
  const s = await db.sets.get(setId);
  if (!s) return false;
  const done = s.completedAt == null;
  await db.transaction('rw', [db.sets, db.syncQueue], async () => {
    await patchRow<SetEntry>('sets', setId, { completedAt: done ? nowIso() : null });
    if (!done) return;
    // Rellena la siguiente serie vacía con el peso y reps recién usados, para registrar con un toque.
    const next = alive(await db.sets.where('sessionExerciseId').equals(s.sessionExerciseId).toArray())
      .filter((x) => x.setNumber > s.setNumber && !x.completedAt)
      .sort((a, b) => a.setNumber - b.setNumber)[0];
    if (next && next.weightKg == null && next.weightLeftKg == null && next.reps == null) {
      await patchRow<SetEntry>('sets', next.id, {
        weightKg: s.weightKg,
        weightLeftKg: s.weightLeftKg,
        weightRightKg: s.weightRightKg,
        reps: s.reps,
      });
    }
  });
  return done;
}

export async function addSet(sessionExerciseId: string): Promise<SetEntry> {
  const se = await db.sessionExercises.get(sessionExerciseId);
  if (!se) throw new Error('Ejercicio no encontrado');
  const existing = alive(await db.sets.where('sessionExerciseId').equals(sessionExerciseId).toArray()).sort(
    (a, b) => a.setNumber - b.setNumber,
  );
  const prev = existing[existing.length - 1];
  const s = draftSet(se, (prev?.setNumber ?? 0) + 1, prev, 'none');
  s.technique = 'none';
  await putRow('sets', s);
  return s;
}

/** Elimina una serie y renumera las restantes. */
export async function deleteSet(setId: string) {
  const s = await db.sets.get(setId);
  if (!s) return;
  await db.transaction('rw', [db.sets, db.setPhases, db.syncQueue], async () => {
    await softDelete('sets', [setId]);
    const phases = alive(await db.setPhases.where('setId').equals(setId).toArray());
    await softDelete('setPhases', phases.map((p) => p.id));
    const rest = alive(await db.sets.where('sessionExerciseId').equals(s.sessionExerciseId).toArray()).sort(
      (a, b) => a.setNumber - b.setNumber,
    );
    for (let i = 0; i < rest.length; i++) {
      if (rest[i].setNumber !== i + 1) await patchRow<SetEntry>('sets', rest[i].id, { setNumber: i + 1 });
    }
  });
}

export async function addPhase(setId: string): Promise<void> {
  const s = await db.sets.get(setId);
  if (!s) return;
  const phases = alive(await db.setPhases.where('setId').equals(setId).toArray()).sort((a, b) => a.order - b.order);
  const lastW = phases.length ? phases[phases.length - 1].weightKg : (s.weightKg ?? 0);
  const phase: SetPhase = {
    ...meta(),
    setId,
    sessionId: s.sessionId,
    order: phases.length + 1,
    // Sugerencia para drop set: ~20 % menos de peso; en rest-pause, el mismo peso.
    weightKg: s.technique === 'dropset' ? Math.max(0, Math.round(lastW * 0.8 * 2) / 2) : lastW,
    reps: 0,
  };
  await putRow('setPhases', phase);
}

export async function updatePhase(phaseId: string, changes: Partial<SetPhase>) {
  await patchRow<SetPhase>('setPhases', phaseId, changes);
}

export async function deletePhase(phaseId: string) {
  await softDelete('setPhases', [phaseId]);
}

/**
 * Cambia el ejercicio realizado por una alternativa (o vuelve al programado).
 * Si ya hay series confirmadas, NO se reasignan: se crea un bloque nuevo para la alternativa,
 * así cada ejercicio conserva su propio historial.
 */
export async function swapExercise(sessionExerciseId: string, exerciseId: string): Promise<string> {
  const se = await db.sessionExercises.get(sessionExerciseId);
  if (!se) throw new Error('Ejercicio no encontrado');
  if (se.performedExerciseId === exerciseId) return se.id;
  const sets = alive(await db.sets.where('sessionExerciseId').equals(se.id).toArray());
  const hasDone = sets.some((s) => s.completedAt);
  const isAlternative = exerciseId !== se.plannedExerciseId;

  if (!hasDone) {
    const updated: SessionExercise = { ...se, performedExerciseId: exerciseId, isAlternative };
    const fresh = await draftSetsFor(updated);
    await db.transaction('rw', [db.sessionExercises, db.sets, db.setPhases, db.syncQueue], async () => {
      await patchRow<SessionExercise>('sessionExercises', se.id, { performedExerciseId: exerciseId, isAlternative });
      await softDelete('sets', sets.map((s) => s.id));
      await putRows('sets', fresh);
    });
    return se.id;
  }

  // Hay series hechas: se cierra este bloque y se crea otro con la alternativa debajo.
  const siblings = alive(await db.sessionExercises.where('sessionId').equals(se.sessionId).toArray());
  const doneCount = sets.filter((s) => s.completedAt).length;
  const remainingSets = Math.max(1, se.target.sets - doneCount);
  const next: SessionExercise = {
    ...meta(),
    sessionId: se.sessionId,
    order: se.order + 0.5,
    templateExerciseId: se.templateExerciseId,
    plannedExerciseId: se.plannedExerciseId,
    performedExerciseId: exerciseId,
    isAlternative,
    target: { ...se.target, sets: remainingSets },
    supersetGroup: se.supersetGroup,
    completed: false,
    notes: se.notes,
  };
  const fresh = await draftSetsFor(next);
  await db.transaction('rw', [db.sessionExercises, db.sets, db.syncQueue], async () => {
    await softDelete('sets', sets.filter((s) => !s.completedAt).map((s) => s.id));
    await patchRow<SessionExercise>('sessionExercises', se.id, { completed: true, target: { ...se.target, sets: doneCount } });
    await putRow('sessionExercises', next);
    await putRows('sets', fresh);
    // Renumera el orden para mantener enteros.
    const all = [...siblings.filter((s) => s.id !== se.id), { ...se }, next].sort((a, b) => a.order - b.order);
    for (let i = 0; i < all.length; i++) {
      if (all[i].order !== i) await patchRow<SessionExercise>('sessionExercises', all[i].id, { order: i });
    }
  });
  return next.id;
}

export async function setExerciseCompleted(sessionExerciseId: string, completed: boolean) {
  await patchRow<SessionExercise>('sessionExercises', sessionExerciseId, { completed });
}

/** Termina el entrenamiento: descarta las series sin confirmar y guarda la hora de fin. */
export async function finishSession(sessionId: string, notes?: string) {
  await db.transaction('rw', [db.workoutSessions, db.sets, db.setPhases, db.syncQueue], async () => {
    const drafts = alive(await db.sets.where('sessionId').equals(sessionId).toArray()).filter((s) => !s.completedAt);
    await softDelete('sets', drafts.map((s) => s.id));
    const draftIds = new Set(drafts.map((d) => d.id));
    const phases = alive(await db.setPhases.where('sessionId').equals(sessionId).toArray()).filter((p) => draftIds.has(p.setId));
    await softDelete('setPhases', phases.map((p) => p.id));
    await patchRow<WorkoutSession>('workoutSessions', sessionId, {
      status: 'completed',
      endedAt: nowIso(),
      ...(notes != null ? { notes } : {}),
    });
  });
}

/** Descarta un entrenamiento en curso (queda marcado, no se borra físicamente). */
export async function discardSession(sessionId: string) {
  await patchRow<WorkoutSession>('workoutSessions', sessionId, { status: 'discarded', endedAt: nowIso() });
}

/** Borra una sesión del historial y todo lo que cuelga de ella (borrado suave). */
export async function deleteSession(sessionId: string) {
  await db.transaction(
    'rw',
    [db.workoutSessions, db.sessionExercises, db.sets, db.setPhases, db.cardioSessions, db.syncQueue],
    async () => {
      await softDelete('setPhases', (await db.setPhases.where('sessionId').equals(sessionId).primaryKeys()) as string[]);
      await softDelete('sets', (await db.sets.where('sessionId').equals(sessionId).primaryKeys()) as string[]);
      await softDelete('sessionExercises', (await db.sessionExercises.where('sessionId').equals(sessionId).primaryKeys()) as string[]);
      await softDelete('cardioSessions', (await db.cardioSessions.where('sessionId').equals(sessionId).primaryKeys()) as string[]);
      await softDelete('workoutSessions', [sessionId]);
    },
  );
}

export async function addCardio(input: {
  sessionId: string | null;
  type: CardioType;
  durationMin: number;
  rpe: number | null;
  notes: string;
}): Promise<CardioSession> {
  const at = nowIso();
  const row: CardioSession = { ...meta(undefined, at), ...input, performedAt: at, localDate: toLocalDate() };
  return putRow('cardioSessions', row);
}

export async function addBodyWeight(weightKg: number, date: Date = new Date(), notes = ''): Promise<BodyWeightEntry> {
  const row: BodyWeightEntry = {
    ...meta(),
    measuredAt: date.toISOString(),
    localDate: toLocalDate(date),
    weightKg,
    notes,
  };
  return putRow('bodyWeightEntries', row);
}
