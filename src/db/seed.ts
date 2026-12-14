import type { Exercise, ExerciseAlternative, Profile, Settings, TemplateExercise, WorkoutTemplate, Weekday } from '@/domain/types';
import { nowIso } from '@/lib/dates';
import { stableId } from '@/lib/ids';
import { EXERCISE_SEEDS, imagesFor } from '@/seed/exercises';
import { ROUTINE_SEEDS } from '@/seed/routines';
import { db } from './schema';
import { meta, putRows } from './repo';

export const SETTINGS_ID = stableId('settings');
export const PROFILE_ID = stableId('profile');
export const exerciseIdFor = (slug: string) => stableId(`exercise:${slug}`);

export const DEFAULT_REST = { principal: 120, secundario: 90, aislamiento: 60, superserie: 90 };

/** Carga la rutina inicial y el catálogo la primera vez. Idempotente. */
export async function ensureSeeded(): Promise<void> {
  const already = await db.workoutTemplates.count();
  if (already > 0) {
    await backfillImages();
    return;
  }
  const at = nowIso();

  const exercises: Exercise[] = EXERCISE_SEEDS.map((e) => ({
    ...meta(exerciseIdFor(e.slug), at),
    slug: e.slug,
    name: e.name,
    primaryMuscles: e.primary,
    secondaryMuscles: e.secondary,
    equipment: e.equipment,
    category: e.category,
    description: e.description,
    images: imagesFor(e.slug),
    perHand: e.perHand ?? false,
    archived: false,
  }));

  const templates: WorkoutTemplate[] = [];
  const tex: TemplateExercise[] = [];
  const alts: ExerciseAlternative[] = [];
  const schedule = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null } as Record<Weekday, string | null>;

  ROUTINE_SEEDS.forEach((r, i) => {
    const tid = stableId(`template:${r.key}`);
    templates.push({
      ...meta(tid, at),
      name: r.name,
      description: r.description,
      muscleGroups: r.muscleGroups,
      estimatedMinutes: r.estimatedMinutes,
      order: i,
      archived: false,
    });
    schedule[r.weekday as Weekday] = tid;
    r.exercises.forEach((e, j) => {
      const teId = stableId(`template-exercise:${r.key}:${j}`);
      tex.push({
        ...meta(teId, at),
        templateId: tid,
        exerciseId: exerciseIdFor(e.exercise),
        order: j,
        sets: e.sets,
        repMin: e.repMin,
        repMax: e.repMax,
        restSeconds: e.restSeconds,
        restMinSeconds: e.restMinSeconds ?? null,
        technique: e.technique ?? 'none',
        supersetGroup: e.supersetGroup ?? null,
        notes: e.notes ?? '',
        archived: false,
      });
      e.alternatives.forEach((a, k) => {
        alts.push({ ...meta(stableId(`alternative:${r.key}:${j}:${a}`), at), templateExerciseId: teId, exerciseId: exerciseIdFor(a), order: k });
      });
    });
  });

  const settings: Settings = {
    ...meta(SETTINGS_ID, at),
    restDefaults: DEFAULT_REST,
    schedule,
    theme: 'dark',
    timerSound: true,
    keepScreenOn: true,
  };

  const profile: Profile = {
    ...meta(PROFILE_ID, at),
    displayName: '',
    birthDate: null,
    heightCm: null,
    goal: '',
    weeklyFrequency: 4,
    onboarded: false,
  };

  await db.transaction('rw', db.tables, async () => {
    if ((await db.workoutTemplates.count()) > 0) return;
    await putRows('exercises', exercises);
    await putRows('workoutTemplates', templates);
    await putRows('templateExercises', tex);
    await putRows('exerciseAlternatives', alts);
    await putRows('settings', [settings]);
    await putRows('profiles', [profile]);
  });
}

/** Añade fotos nuevas del catálogo a ejercicios ya guardados que aún no tienen. */
async function backfillImages(): Promise<void> {
  const rows = await db.exercises.toArray();
  const updates = rows
    .filter((e) => (!e.images || e.images.length === 0) && imagesFor(e.slug).length > 0 && e.id === exerciseIdFor(e.slug))
    .map((e) => ({ ...e, images: imagesFor(e.slug) }));
  if (updates.length) await putRows('exercises', updates);
}
