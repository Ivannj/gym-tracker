import { describe, expect, it } from 'vitest';
import { bestMark, mainLoadKg, nextTemplate, performanceBySession, setVolume, totalVolume, volumeByMuscle, workingSetCount } from '@/domain/calc';
import type { Exercise, SetEntry, SetPhase, WorkoutTemplate } from '@/domain/types';

const base = { userId: null, createdAt: '', updatedAt: '', deletedAt: null };
function set(p: Partial<SetEntry>): SetEntry {
  return {
    ...base, id: crypto.randomUUID(), sessionId: 's1', sessionExerciseId: 'se1', exerciseId: 'e1', setNumber: 1,
    weightKg: 40, weightLeftKg: null, weightRightKg: null, reps: 12, rir: null, toFailure: false, technique: 'none',
    isWarmup: false, notes: '', completedAt: '2026-12-01T10:00:00.000Z', ...p,
  };
}
function phase(setId: string, weightKg: number, reps: number): SetPhase {
  return { ...base, id: crypto.randomUUID(), setId, sessionId: 's1', order: 1, weightKg, reps };
}
function ex(id: string, p: Partial<Exercise> = {}): Exercise {
  return { ...base, id, slug: id, name: id, primaryMuscles: ['pecho'], secondaryMuscles: [], equipment: 'maquina', category: 'principal', description: [], image: null, perHand: false, archived: false, ...p };
}

describe('volumen', () => {
  it('kg × reps en una serie normal', () => {
    expect(setVolume(set({}), [], false)).toBe(480);
  });
  it('drop set suma sus fases pero cuenta como 1 serie', () => {
    const s = set({ technique: 'dropset' });
    const phases = [phase(s.id, 30, 6)];
    expect(setVolume(s, phases, false)).toBe(480 + 180);
    expect(workingSetCount([s])).toBe(1);
  });
  it('mancuernas: un peso cuenta por dos manos', () => {
    expect(mainLoadKg(set({ weightKg: 12 }), true)).toBe(24);
  });
  it('mancuernas con peso distinto en cada mano', () => {
    expect(mainLoadKg(set({ weightKg: null, weightLeftKg: 14, weightRightKg: 12 }), true)).toBe(26);
  });
  it('series sin confirmar, de calentamiento o borradas no cuentan', () => {
    expect(setVolume(set({ completedAt: null }), [], false)).toBe(0);
    expect(setVolume(set({ isWarmup: true }), [], false)).toBe(0);
    expect(setVolume(set({ deletedAt: 'x' }), [], false)).toBe(0);
  });
  it('total y por músculo usan el ejercicio realizado', () => {
    const exercises = new Map([['e1', ex('e1')], ['e2', ex('e2', { primaryMuscles: ['espalda'], perHand: true })]]);
    const sets = [set({}), set({ exerciseId: 'e2', weightKg: 10, reps: 10 })];
    expect(totalVolume({ sets, phases: [], exercises })).toBe(480 + 200);
    const byM = volumeByMuscle({ sets, phases: [], exercises });
    expect(byM.get('pecho')).toBe(480);
    expect(byM.get('espalda')).toBe(200);
  });
});

describe('marcas', () => {
  it('mejor marca = mayor peso, y a igual peso más reps', () => {
    const b = bestMark([set({ weightKg: 40, reps: 12 }), set({ weightKg: 45, reps: 8 }), set({ weightKg: 45, reps: 10 })]);
    expect(b).toMatchObject({ weightKg: 45, reps: 10 });
  });
  it('sin registros no hay marca', () => {
    expect(bestMark([])).toBeNull();
  });
  it('agrupa por sesión, la más reciente primero', () => {
    const perf = performanceBySession([
      set({ sessionId: 'a', completedAt: '2026-12-01T10:00:00Z' }),
      set({ sessionId: 'b', completedAt: '2026-12-05T10:00:00Z', setNumber: 2, reps: 11 }),
      set({ sessionId: 'b', completedAt: '2026-12-05T10:01:00Z', setNumber: 1, reps: 12 }),
    ]);
    expect(perf.map((p) => p.sessionId)).toEqual(['b', 'a']);
    expect(perf[0].sets.map((s) => s.reps)).toEqual([12, 11]);
  });
});

describe('próximo entrenamiento por secuencia', () => {
  const t = (id: string, order: number): WorkoutTemplate => ({ ...base, id, name: id, description: '', muscleGroups: [], estimatedMinutes: [50, 60], order, archived: false });
  const templates = [t('push', 0), t('pull', 1), t('piernas', 2), t('torso', 3)];
  it('sin historial, empieza por la primera', () => {
    expect(nextTemplate(templates, [])?.id).toBe('push');
  });
  it('sigue al último completado aunque haya días sin entrenar', () => {
    const sessions = [
      { templateId: 'push', status: 'completed' as const, startedAt: '2026-12-01T10:00:00Z', deletedAt: null },
      { templateId: 'pull', status: 'completed' as const, startedAt: '2026-12-08T10:00:00Z', deletedAt: null },
    ];
    expect(nextTemplate(templates, sessions)?.id).toBe('piernas');
  });
  it('después de TORSO vuelve a PUSH; ignora descartadas', () => {
    const sessions = [
      { templateId: 'torso', status: 'completed' as const, startedAt: '2026-12-01T10:00:00Z', deletedAt: null },
      { templateId: 'pull', status: 'discarded' as const, startedAt: '2026-12-02T10:00:00Z', deletedAt: null },
    ];
    expect(nextTemplate(templates, sessions)?.id).toBe('push');
  });
});
