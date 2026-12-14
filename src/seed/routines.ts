import type { Technique } from '@/domain/types';

export interface TemplateExerciseSeed {
  exercise: string;
  alternatives: string[];
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  restMinSeconds?: number;
  technique?: Technique;
  supersetGroup?: string;
  notes?: string;
}

export interface RoutineSeed {
  key: string;
  name: string;
  description: string;
  muscleGroups: string[];
  estimatedMinutes: [number, number];
  /** Día previsto, 0 = lunes. */
  weekday: number;
  exercises: TemplateExerciseSeed[];
}

/** Rutina inicial de Ivan. No modificar sin consultarle. */
export const ROUTINE_SEEDS: RoutineSeed[] = [
  {
    key: 'push', name: 'PUSH', description: 'Empuje: pecho, hombros y tríceps.',
    muscleGroups: ['Pecho', 'Hombros', 'Tríceps'], estimatedMinutes: [50, 60], weekday: 0,
    exercises: [
      { exercise: 'press-pecho-maquina', alternatives: ['press-pecho-mancuernas'], sets: 3, repMin: 8, repMax: 12, restSeconds: 120 },
      { exercise: 'press-inclinado-maquina', alternatives: ['press-inclinado-mancuernas'], sets: 2, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'elevaciones-laterales-maquina', alternatives: ['elevaciones-laterales-polea'], sets: 3, repMin: 12, repMax: 15, restSeconds: 60 },
      { exercise: 'extension-triceps-cuerda', alternatives: ['extension-triceps-barra-polea'], sets: 3, repMin: 10, repMax: 15, restSeconds: 60 },
      { exercise: 'aperturas-maquina', alternatives: ['aperturas-poleas'], sets: 2, repMin: 12, repMax: 15, restSeconds: 60, technique: 'dropset' },
    ],
  },
  {
    key: 'pull', name: 'PULL', description: 'Tirón: espalda, deltoides posteriores y bíceps.',
    muscleGroups: ['Espalda', 'Deltoides posterior', 'Bíceps'], estimatedMinutes: [50, 60], weekday: 1,
    exercises: [
      { exercise: 'jalon-pecho', alternatives: ['jalon-convergente-maquina'], sets: 3, repMin: 8, repMax: 12, restSeconds: 120 },
      { exercise: 'remo-pecho-apoyado', alternatives: ['remo-sentado-polea'], sets: 3, repMin: 8, repMax: 12, restSeconds: 120 },
      { exercise: 'aperturas-inversas-maquina', alternatives: ['face-pull-polea'], sets: 2, repMin: 12, repMax: 15, restSeconds: 60 },
      { exercise: 'curl-biceps-maquina', alternatives: ['curl-biceps-polea'], sets: 3, repMin: 10, repMax: 12, restSeconds: 75, technique: 'restpause' },
      { exercise: 'curl-martillo-mancuernas', alternatives: ['curl-martillo-cuerda'], sets: 2, repMin: 10, repMax: 12, restSeconds: 60 },
    ],
  },
  {
    key: 'piernas', name: 'PIERNAS', description: 'Pierna completa: cuádriceps, isquiotibiales, glúteos y gemelos.',
    muscleGroups: ['Cuádriceps', 'Isquiotibiales', 'Glúteos', 'Gemelos'], estimatedMinutes: [50, 60], weekday: 3,
    exercises: [
      { exercise: 'prensa-piernas', alternatives: ['hack-squat-maquina'], sets: 3, repMin: 10, repMax: 12, restSeconds: 120, notes: 'Hack squat con recorrido cómodo.' },
      { exercise: 'curl-femoral-sentado', alternatives: ['curl-femoral-tumbado'], sets: 3, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'extension-cuadriceps', alternatives: ['extension-cuadriceps-unilateral'], sets: 2, repMin: 12, repMax: 15, restSeconds: 75, technique: 'dropset' },
      { exercise: 'hip-thrust-maquina', alternatives: ['pull-through-polea'], sets: 2, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'gemelos-sentado', alternatives: ['gemelos-de-pie-maquina'], sets: 3, repMin: 12, repMax: 15, restSeconds: 60 },
    ],
  },
  {
    key: 'torso', name: 'TORSO', description: 'Torso completo: pecho, espalda, hombros y brazos.',
    muscleGroups: ['Pecho', 'Espalda', 'Hombros', 'Brazos'], estimatedMinutes: [50, 60], weekday: 4,
    exercises: [
      { exercise: 'press-pecho-maquina', alternatives: ['press-pecho-mancuernas'], sets: 2, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'remo-sentado-polea', alternatives: ['remo-pecho-apoyado'], sets: 3, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'jalon-agarre-neutro', alternatives: ['jalon-agarre-estrecho'], sets: 2, repMin: 10, repMax: 12, restSeconds: 90 },
      { exercise: 'elevaciones-laterales-polea', alternatives: ['elevaciones-laterales-mancuernas'], sets: 2, repMin: 12, repMax: 15, restSeconds: 60 },
      { exercise: 'curl-biceps-polea', alternatives: ['curl-biceps-maquina'], sets: 2, repMin: 12, repMax: 15, restSeconds: 0, supersetGroup: 'A', notes: 'Superserie: sin descanso, pasa a la extensión de tríceps.' },
      { exercise: 'extension-triceps-cuerda', alternatives: ['extension-triceps-barra-polea'], sets: 2, repMin: 12, repMax: 15, restSeconds: 90, restMinSeconds: 60, supersetGroup: 'A', notes: 'Descansa 60-90 s tras completar ambos ejercicios.' },
    ],
  },
];
