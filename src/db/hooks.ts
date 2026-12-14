import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise } from '@/domain/types';
import { db } from './schema';
import { alive } from './repo';
import { PROFILE_ID, SETTINGS_ID } from './seed';

export function useExercisesMap(): Map<string, Exercise> | undefined {
  return useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);
}

export function useTemplates() {
  return useLiveQuery(async () => alive(await db.workoutTemplates.orderBy('order').toArray()).filter((t) => !t.archived), []);
}

export function useSettings() {
  return useLiveQuery(() => db.settings.get(SETTINGS_ID), []);
}

export function useProfile() {
  return useLiveQuery(() => db.profiles.get(PROFILE_ID), []);
}

export function useActiveSession() {
  return useLiveQuery(async () => {
    const rows = alive(await db.workoutSessions.where('status').equals('active').toArray());
    return rows.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0] ?? null;
  }, []);
}

export function useCompletedSessions() {
  return useLiveQuery(async () => {
    const rows = alive(await db.workoutSessions.where('status').equals('completed').toArray());
    return rows.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
  }, []);
}

export function usePendingSyncCount() {
  return useLiveQuery(() => db.syncQueue.count(), []);
}
