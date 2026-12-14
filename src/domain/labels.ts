import type { CardioType, Equipment, Muscle, Technique } from './types';

export const MUSCLE_LABELS: Record<Muscle, string> = {
  pecho: 'Pecho',
  hombros: 'Hombros',
  triceps: 'Tríceps',
  espalda: 'Espalda',
  deltoides_posterior: 'Deltoides posterior',
  biceps: 'Bíceps',
  antebrazo: 'Antebrazo',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  gluteos: 'Glúteos',
  gemelos: 'Gemelos',
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  maquina: 'Máquina',
  polea: 'Polea',
  mancuernas: 'Mancuernas',
  barra: 'Barra',
  peso_corporal: 'Peso corporal',
};

export const TECHNIQUE_LABELS: Record<Technique, string> = {
  none: 'Normal',
  dropset: 'Drop set',
  restpause: 'Rest-pause',
};

export const CARDIO_LABELS: Record<CardioType, string> = {
  bici: 'Bicicleta estática',
  cuerda: 'Cuerda',
};
