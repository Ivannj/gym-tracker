import Dexie, { type Table } from 'dexie';
import type {
  BodyWeightEntry,
  CardioSession,
  Exercise,
  ExerciseAlternative,
  Profile,
  SessionExercise,
  SetEntry,
  SetPhase,
  Settings,
  SyncQueueEntry,
  SyncStateEntry,
  TemplateExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '@/domain/types';

export class GymDB extends Dexie {
  profiles!: Table<Profile, string>;
  settings!: Table<Settings, string>;
  exercises!: Table<Exercise, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  templateExercises!: Table<TemplateExercise, string>;
  exerciseAlternatives!: Table<ExerciseAlternative, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  sessionExercises!: Table<SessionExercise, string>;
  sets!: Table<SetEntry, string>;
  setPhases!: Table<SetPhase, string>;
  cardioSessions!: Table<CardioSession, string>;
  bodyWeightEntries!: Table<BodyWeightEntry, string>;
  syncQueue!: Table<SyncQueueEntry, [string, string]>;
  syncState!: Table<SyncStateEntry, string>;

  constructor(name = 'gym-tracker') {
    super(name);
    this.version(1).stores({
      profiles: 'id',
      settings: 'id',
      exercises: 'id, slug',
      workoutTemplates: 'id, order',
      templateExercises: 'id, templateId, exerciseId',
      exerciseAlternatives: 'id, templateExerciseId',
      workoutSessions: 'id, status, startedAt, localDate, templateId',
      sessionExercises: 'id, sessionId',
      sets: 'id, sessionId, sessionExerciseId, [exerciseId+completedAt]',
      setPhases: 'id, setId, sessionId',
      cardioSessions: 'id, sessionId, performedAt',
      bodyWeightEntries: 'id, measuredAt',
      syncQueue: '[table+rowId], nextAttemptAt',
      syncState: 'key',
    });
  }
}

export let db = new GymDB();

/** Solo para pruebas: usar otra base de datos. */
export function __setDb(next: GymDB) {
  db = next;
}
