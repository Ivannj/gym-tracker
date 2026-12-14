/** Fecha-hora ISO 8601 en UTC, p. ej. 2026-12-14T11:49:34.000Z */
export type ISODateTime = string;
/** Fecha local del usuario, YYYY-MM-DD */
export type LocalDate = string;

/** Campos comunes de todo registro sincronizable. */
export interface SyncMeta {
  id: string;
  userId: string | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  /** Borrado suave: nunca se borra físicamente un registro. */
  deletedAt: ISODateTime | null;
}

export type Equipment = 'maquina' | 'polea' | 'mancuernas' | 'barra' | 'peso_corporal';

export type Muscle =
  | 'pecho'
  | 'hombros'
  | 'triceps'
  | 'espalda'
  | 'deltoides_posterior'
  | 'biceps'
  | 'antebrazo'
  | 'cuadriceps'
  | 'isquiotibiales'
  | 'gluteos'
  | 'gemelos';

export type Technique = 'none' | 'dropset' | 'restpause';

export type ExerciseCategory = 'principal' | 'secundario' | 'aislamiento';

export interface Exercise extends SyncMeta {
  slug: string;
  name: string;
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  equipment: Equipment;
  category: ExerciseCategory;
  /** Puntos clave de técnica, breves. */
  description: string[];
  /** Rutas relativas dentro de /public (posición inicial y final). Vacío si no hay fotos. */
  images: string[];
  /** El peso se apunta por mancuerna (una en cada mano). */
  perHand: boolean;
  archived: boolean;
}

export interface Profile extends SyncMeta {
  displayName: string;
  birthDate: LocalDate | null;
  heightCm: number | null;
  goal: string;
  weeklyFrequency: number;
  onboarded: boolean;
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = lunes

export interface RestDefaults {
  principal: number;
  secundario: number;
  aislamiento: number;
  superserie: number;
}

export interface Settings extends SyncMeta {
  restDefaults: RestDefaults;
  /** Días previstos de cada rutina (0 = lunes). Orientativo: el próximo entreno sigue la secuencia. */
  schedule: Record<Weekday, string | null>;
  theme: 'dark';
  timerSound: boolean;
  keepScreenOn: boolean;
}

export interface WorkoutTemplate extends SyncMeta {
  name: string;
  description: string;
  muscleGroups: string[];
  estimatedMinutes: [number, number];
  /** Posición en la secuencia PUSH → PULL → PIERNAS → TORSO. */
  order: number;
  archived: boolean;
}

export interface TemplateExercise extends SyncMeta {
  templateId: string;
  exerciseId: string;
  order: number;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  /** Para descansos en rango (p. ej. superserie 60-90 s). */
  restMinSeconds: number | null;
  /** Técnica aplicada en la última serie. */
  technique: Technique;
  /** Ejercicios con el mismo grupo forman una superserie. */
  supersetGroup: string | null;
  notes: string;
  archived: boolean;
}

export interface ExerciseAlternative extends SyncMeta {
  templateExerciseId: string;
  exerciseId: string;
  order: number;
}

export type SessionStatus = 'active' | 'completed' | 'discarded';

export interface WorkoutSession extends SyncMeta {
  templateId: string | null;
  /** Copia del nombre de la rutina ese día (el historial sobrevive a cambios). */
  templateName: string;
  startedAt: ISODateTime;
  endedAt: ISODateTime | null;
  localDate: LocalDate;
  timeZone: string;
  status: SessionStatus;
  notes: string;
}

export interface SessionTarget {
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  restMinSeconds: number | null;
  technique: Technique;
}

export interface SessionExercise extends SyncMeta {
  sessionId: string;
  order: number;
  templateExerciseId: string | null;
  /** Ejercicio programado en la rutina. */
  plannedExerciseId: string;
  /** Ejercicio realmente realizado (puede ser una alternativa). */
  performedExerciseId: string;
  isAlternative: boolean;
  target: SessionTarget;
  supersetGroup: string | null;
  completed: boolean;
  notes: string;
}

export interface SetEntry extends SyncMeta {
  sessionId: string;
  sessionExerciseId: string;
  /** Ejercicio realizado (desnormalizado para consultar el historial). */
  exerciseId: string;
  setNumber: number;
  /** Peso de la fase principal. En ejercicios con mancuernas, peso de cada mancuerna. */
  weightKg: number | null;
  /** Solo si se usan mancuernas de distinto peso en cada mano. */
  weightLeftKg: number | null;
  weightRightKg: number | null;
  reps: number | null;
  rir: number | null;
  toFailure: boolean;
  technique: Technique;
  isWarmup: boolean;
  notes: string;
  /** null = serie aún sin confirmar (borrador). */
  completedAt: ISODateTime | null;
}

/** Fases extra de una drop set o rest-pause. La fase principal es la propia serie. */
export interface SetPhase extends SyncMeta {
  setId: string;
  sessionId: string;
  order: number;
  weightKg: number;
  reps: number;
}

export type CardioType = 'bici' | 'cuerda';

export interface CardioSession extends SyncMeta {
  sessionId: string | null;
  type: CardioType;
  durationMin: number;
  rpe: number | null;
  notes: string;
  performedAt: ISODateTime;
  localDate: LocalDate;
}

export interface BodyWeightEntry extends SyncMeta {
  measuredAt: ISODateTime;
  localDate: LocalDate;
  weightKg: number;
  notes: string;
}

export const SYNC_TABLES = [
  'profiles',
  'settings',
  'exercises',
  'workoutTemplates',
  'templateExercises',
  'exerciseAlternatives',
  'workoutSessions',
  'sessionExercises',
  'sets',
  'setPhases',
  'cardioSessions',
  'bodyWeightEntries',
] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];

export interface SyncQueueEntry {
  table: SyncTable;
  rowId: string;
  queuedAt: ISODateTime;
  attempts: number;
  nextAttemptAt: ISODateTime;
  lastError: string | null;
}

export interface SyncStateEntry {
  key: string;
  value: string;
}
