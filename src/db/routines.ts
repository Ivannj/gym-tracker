import type { Exercise, ExerciseAlternative, TemplateExercise, WorkoutTemplate } from '@/domain/types';
import { db } from './schema';
import { alive, meta, patchRow, putRow, softDelete } from './repo';
import { DEFAULT_REST, SETTINGS_ID } from './seed';

export async function templateExercises(templateId: string): Promise<TemplateExercise[]> {
  return alive(await db.templateExercises.where('templateId').equals(templateId).toArray())
    .filter((t) => !t.archived)
    .sort((a, b) => a.order - b.order);
}

export async function updateTemplate(id: string, changes: Partial<WorkoutTemplate>) {
  await patchRow<WorkoutTemplate>('workoutTemplates', id, changes);
}

export async function updateTemplateExercise(id: string, changes: Partial<TemplateExercise>) {
  await patchRow<TemplateExercise>('templateExercises', id, changes);
}

export async function addExerciseToTemplate(templateId: string, exercise: Exercise): Promise<void> {
  const list = await templateExercises(templateId);
  const settings = await db.settings.get(SETTINGS_ID);
  const rest = (settings?.restDefaults ?? DEFAULT_REST)[exercise.category];
  const row: TemplateExercise = {
    ...meta(),
    templateId,
    exerciseId: exercise.id,
    order: list.length,
    sets: 3,
    repMin: exercise.category === 'aislamiento' ? 12 : 8,
    repMax: exercise.category === 'aislamiento' ? 15 : 12,
    restSeconds: rest,
    restMinSeconds: null,
    technique: 'none',
    supersetGroup: null,
    notes: '',
    archived: false,
  };
  await putRow('templateExercises', row);
}

/**
 * Quita un ejercicio de la rutina. Se archiva (no se borra) para que el historial
 * de sesiones pasadas siga apuntando a él.
 */
export async function removeTemplateExercise(id: string) {
  await patchRow<TemplateExercise>('templateExercises', id, { archived: true });
  const t = await db.templateExercises.get(id);
  if (t) await renumber(t.templateId);
}

async function renumber(templateId: string) {
  const list = await templateExercises(templateId);
  for (let i = 0; i < list.length; i++) if (list[i].order !== i) await updateTemplateExercise(list[i].id, { order: i });
}

export async function moveTemplateExercise(id: string, dir: -1 | 1) {
  const t = await db.templateExercises.get(id);
  if (!t) return;
  const list = await templateExercises(t.templateId);
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  await db.transaction('rw', [db.templateExercises, db.syncQueue], async () => {
    await updateTemplateExercise(list[i].id, { order: j });
    await updateTemplateExercise(list[j].id, { order: i });
  });
}

export async function alternativesFor(templateExerciseId: string): Promise<ExerciseAlternative[]> {
  return alive(await db.exerciseAlternatives.where('templateExerciseId').equals(templateExerciseId).toArray()).sort(
    (a, b) => a.order - b.order,
  );
}

export async function addAlternative(templateExerciseId: string, exerciseId: string) {
  const list = await alternativesFor(templateExerciseId);
  if (list.some((a) => a.exerciseId === exerciseId)) return;
  await putRow<ExerciseAlternative>('exerciseAlternatives', { ...meta(), templateExerciseId, exerciseId, order: list.length });
}

export async function removeAlternative(id: string) {
  await softDelete('exerciseAlternatives', [id]);
}

export async function createExercise(input: Pick<Exercise, 'name' | 'primaryMuscles' | 'equipment' | 'category' | 'perHand'>): Promise<Exercise> {
  const slug = input.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const ex: Exercise = {
    ...meta(),
    slug,
    name: input.name.trim(),
    primaryMuscles: input.primaryMuscles,
    secondaryMuscles: [],
    equipment: input.equipment,
    category: input.category,
    description: [],
    image: null,
    perHand: input.perHand,
    archived: false,
  };
  return putRow('exercises', ex);
}
