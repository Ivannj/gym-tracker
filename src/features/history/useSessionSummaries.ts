import { useLiveQuery } from 'dexie-react-hooks';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { totalVolume, workingSetCount } from '@/domain/calc';
import type { Exercise, WorkoutSession } from '@/domain/types';

export interface SessionSummary {
  volume: number;
  sets: number;
  exercises: number;
  cardioMin: number;
}

export function useSessionSummaries(sessions: WorkoutSession[] | undefined, exercises: Map<string, Exercise> | undefined) {
  return useLiveQuery(async () => {
    if (!sessions || !exercises) return undefined;
    const ids = sessions.map((s) => s.id);
    const sets = alive(await db.sets.where('sessionId').anyOf(ids).toArray());
    const phases = alive(await db.setPhases.where('sessionId').anyOf(ids).toArray());
    const cardio = alive(await db.cardioSessions.where('sessionId').anyOf(ids).toArray());
    const out = new Map<string, SessionSummary>();
    for (const id of ids) {
      const ss = sets.filter((s) => s.sessionId === id);
      out.set(id, {
        volume: totalVolume({ sets: ss, phases: phases.filter((p) => p.sessionId === id), exercises }),
        sets: workingSetCount(ss),
        exercises: new Set(ss.filter((s) => s.completedAt).map((s) => s.exerciseId)).size,
        cardioMin: cardio.filter((c) => c.sessionId === id).reduce((a, c) => a + c.durationMin, 0),
      });
    }
    return out;
  }, [sessions, exercises]);
}
