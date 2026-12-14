import type { Equipment, ExerciseCategory, Muscle } from '@/domain/types';

export interface ExerciseSeed {
  slug: string;
  name: string;
  primary: Muscle[];
  secondary: Muscle[];
  equipment: Equipment;
  category: ExerciseCategory;
  perHand?: boolean;
  description: string[];
}

/** Catálogo inicial: los ejercicios de la rutina y sus alternativas. */
/** Ejercicios con fotos en public/exercises/<slug>-0.jpg y -1.jpg. */
export const SLUGS_WITH_IMAGES = new Set([
  'press-pecho-maquina', 'press-pecho-mancuernas', 'press-inclinado-maquina', 'press-inclinado-mancuernas',
  'elevaciones-laterales-mancuernas', 'extension-triceps-cuerda', 'extension-triceps-barra-polea', 'aperturas-maquina',
  'aperturas-poleas', 'jalon-pecho', 'jalon-convergente-maquina', 'remo-pecho-apoyado', 'remo-sentado-polea',
  'aperturas-inversas-maquina', 'face-pull-polea', 'curl-biceps-polea', 'curl-martillo-mancuernas', 'prensa-piernas',
  'hack-squat-maquina', 'curl-femoral-sentado', 'curl-femoral-tumbado', 'extension-cuadriceps',
  'extension-cuadriceps-unilateral', 'hip-thrust-maquina', 'gemelos-sentado', 'gemelos-de-pie-maquina',
  'jalon-agarre-neutro', 'jalon-agarre-estrecho',
]);

export const imagesFor = (slug: string): string[] =>
  SLUGS_WITH_IMAGES.has(slug) ? [`exercises/${slug}-0.jpg`, `exercises/${slug}-1.jpg`] : [];

export const EXERCISE_SEEDS: ExerciseSeed[] = [
  // PUSH
  {
    slug: 'press-pecho-maquina', name: 'Press de pecho en máquina', primary: ['pecho'], secondary: ['triceps', 'hombros'],
    equipment: 'maquina', category: 'principal',
    description: ['Asiento a la altura que deje las asas a media altura del pecho.', 'Escápulas juntas y pecho alto durante todo el recorrido.', 'Empuja sin bloquear los codos y baja controlado.'],
  },
  {
    slug: 'press-pecho-mancuernas', name: 'Press de pecho con mancuernas', primary: ['pecho'], secondary: ['triceps', 'hombros'],
    equipment: 'mancuernas', category: 'principal', perHand: true,
    description: ['Tumbado en banco plano, pies firmes en el suelo.', 'Codos a unos 45° del cuerpo, baja hasta notar estiramiento en el pecho.', 'Sube juntando ligeramente las mancuernas sin chocarlas.'],
  },
  {
    slug: 'press-inclinado-maquina', name: 'Press inclinado en máquina', primary: ['pecho'], secondary: ['hombros', 'triceps'],
    equipment: 'maquina', category: 'secundario',
    description: ['Ajusta el asiento para empujar hacia la parte alta del pecho.', 'Espalda apoyada y escápulas atrás.', 'Recorrido completo y controlado, sin rebotar.'],
  },
  {
    slug: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', primary: ['pecho'], secondary: ['hombros', 'triceps'],
    equipment: 'mancuernas', category: 'secundario', perHand: true,
    description: ['Banco a 30-45°.', 'Baja las mancuernas a la altura de la parte alta del pecho.', 'Empuja hacia arriba y ligeramente hacia dentro.'],
  },
  {
    slug: 'elevaciones-laterales-maquina', name: 'Elevaciones laterales en máquina', primary: ['hombros'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Hombros alineados con el eje de la máquina.', 'Sube con los codos hasta la altura de los hombros.', 'Baja despacio, sin dejar caer el peso.'],
  },
  {
    slug: 'elevaciones-laterales-polea', name: 'Elevaciones laterales en polea', primary: ['hombros'], secondary: [],
    equipment: 'polea', category: 'aislamiento',
    description: ['Polea baja, agarre con la mano contraria al lado de la polea.', 'Codo ligeramente flexionado, sube hasta la altura del hombro.', 'Controla la bajada manteniendo tensión.'],
  },
  {
    slug: 'elevaciones-laterales-mancuernas', name: 'Elevaciones laterales con mancuernas', primary: ['hombros'], secondary: [],
    equipment: 'mancuernas', category: 'aislamiento', perHand: true,
    description: ['De pie, ligera inclinación hacia delante.', 'Sube los brazos hacia los lados hasta la altura de los hombros.', 'Sin balanceo; baja controlado.'],
  },
  {
    slug: 'extension-triceps-cuerda', name: 'Extensión de tríceps con cuerda', primary: ['triceps'], secondary: [],
    equipment: 'polea', category: 'aislamiento',
    description: ['Codos pegados al cuerpo y fijos.', 'Extiende y separa la cuerda abajo.', 'Sube hasta 90° sin mover los hombros.'],
  },
  {
    slug: 'extension-triceps-barra-polea', name: 'Extensión de tríceps con barra en polea', primary: ['triceps'], secondary: [],
    equipment: 'polea', category: 'aislamiento',
    description: ['Agarre a la anchura de los hombros.', 'Codos fijos junto al cuerpo, extiende por completo.', 'Vuelve controlado hasta 90°.'],
  },
  {
    slug: 'aperturas-maquina', name: 'Aperturas en máquina (pec deck)', primary: ['pecho'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Asas a la altura del pecho, codos ligeramente flexionados.', 'Junta las manos apretando el pecho.', 'Abre hasta notar estiramiento sin forzar el hombro.'],
  },
  {
    slug: 'aperturas-poleas', name: 'Aperturas en poleas', primary: ['pecho'], secondary: [],
    equipment: 'polea', category: 'aislamiento',
    description: ['Poleas a la altura de los hombros, un paso adelante.', 'Brazos semiflexionados, junta las manos delante del pecho.', 'Abre despacio manteniendo la tensión.'],
  },
  // PULL
  {
    slug: 'jalon-pecho', name: 'Jalón al pecho', primary: ['espalda'], secondary: ['biceps'],
    equipment: 'polea', category: 'principal',
    description: ['Agarre algo más ancho que los hombros, muslos bien sujetos.', 'Pecho alto, tira de la barra hacia la parte alta del pecho.', 'Sube controlando hasta estirar los brazos.'],
  },
  {
    slug: 'jalon-convergente-maquina', name: 'Jalón convergente en máquina', primary: ['espalda'], secondary: ['biceps'],
    equipment: 'maquina', category: 'principal',
    description: ['Ajusta el asiento para llegar a las asas con los brazos estirados.', 'Tira llevando los codos hacia abajo y atrás.', 'Sube despacio hasta notar estiramiento.'],
  },
  {
    slug: 'remo-pecho-apoyado', name: 'Remo con pecho apoyado', primary: ['espalda'], secondary: ['biceps', 'deltoides_posterior'],
    equipment: 'maquina', category: 'principal',
    description: ['Pecho firme contra el respaldo.', 'Tira de los codos hacia atrás juntando las escápulas.', 'Estira los brazos por completo al volver.'],
  },
  {
    slug: 'remo-sentado-polea', name: 'Remo sentado en polea', primary: ['espalda'], secondary: ['biceps', 'deltoides_posterior'],
    equipment: 'polea', category: 'principal',
    description: ['Espalda recta, rodillas ligeramente flexionadas.', 'Tira del agarre hacia el ombligo sin balancearte.', 'Vuelve estirando los brazos y dejando avanzar los hombros.'],
  },
  {
    slug: 'aperturas-inversas-maquina', name: 'Aperturas inversas en máquina', primary: ['deltoides_posterior'], secondary: ['espalda'],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Pecho contra el respaldo, asas a la altura de los hombros.', 'Abre los brazos hacia atrás con codos casi estirados.', 'Vuelve despacio sin dejar que las placas choquen.'],
  },
  {
    slug: 'face-pull-polea', name: 'Face pull en polea', primary: ['deltoides_posterior'], secondary: ['espalda'],
    equipment: 'polea', category: 'aislamiento',
    description: ['Polea a la altura de la cara, con cuerda.', 'Tira hacia la cara separando las manos.', 'Codos altos; vuelve controlado.'],
  },
  {
    slug: 'curl-biceps-maquina', name: 'Curl de bíceps en máquina', primary: ['biceps'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Axilas apoyadas en el borde del soporte.', 'Sube sin despegar los brazos del apoyo.', 'Baja hasta casi estirar el brazo.'],
  },
  {
    slug: 'curl-biceps-polea', name: 'Curl de bíceps en polea', primary: ['biceps'], secondary: [],
    equipment: 'polea', category: 'aislamiento',
    description: ['Polea baja, codos pegados al cuerpo.', 'Sube sin mover los codos hacia delante.', 'Baja controlado manteniendo tensión.'],
  },
  {
    slug: 'curl-martillo-mancuernas', name: 'Curl martillo con mancuernas', primary: ['biceps'], secondary: ['antebrazo'],
    equipment: 'mancuernas', category: 'aislamiento', perHand: true,
    description: ['Palmas mirándose entre sí.', 'Codos fijos junto al cuerpo.', 'Sube y baja sin balanceo.'],
  },
  {
    slug: 'curl-martillo-cuerda', name: 'Curl martillo con cuerda', primary: ['biceps'], secondary: ['antebrazo'],
    equipment: 'polea', category: 'aislamiento',
    description: ['Polea baja con cuerda, agarre neutro.', 'Codos pegados, sube hasta el pecho.', 'Baja despacio.'],
  },
  // PIERNAS
  {
    slug: 'prensa-piernas', name: 'Prensa de piernas', primary: ['cuadriceps'], secondary: ['gluteos', 'isquiotibiales'],
    equipment: 'maquina', category: 'principal',
    description: ['Pies a la anchura de las caderas en mitad de la plataforma.', 'Baja hasta donde la zona lumbar siga apoyada.', 'Empuja sin bloquear las rodillas.'],
  },
  {
    slug: 'hack-squat-maquina', name: 'Hack squat en máquina', primary: ['cuadriceps'], secondary: ['gluteos'],
    equipment: 'maquina', category: 'principal',
    description: ['Espalda y hombros bien apoyados.', 'Baja en un recorrido cómodo, sin molestias.', 'Sube empujando con todo el pie.'],
  },
  {
    slug: 'curl-femoral-sentado', name: 'Curl femoral sentado', primary: ['isquiotibiales'], secondary: [],
    equipment: 'maquina', category: 'secundario',
    description: ['Rodilla alineada con el eje de la máquina.', 'Flexiona llevando los talones hacia abajo y atrás.', 'Vuelve despacio hasta estirar.'],
  },
  {
    slug: 'curl-femoral-tumbado', name: 'Curl femoral tumbado', primary: ['isquiotibiales'], secondary: [],
    equipment: 'maquina', category: 'secundario',
    description: ['Cadera pegada al banco.', 'Lleva los talones hacia los glúteos.', 'Baja controlado sin perder tensión.'],
  },
  {
    slug: 'extension-cuadriceps', name: 'Extensión de cuádriceps', primary: ['cuadriceps'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Rodilla alineada con el eje, espalda apoyada.', 'Extiende y aprieta arriba un segundo.', 'Baja despacio.'],
  },
  {
    slug: 'extension-cuadriceps-unilateral', name: 'Extensión de cuádriceps unilateral', primary: ['cuadriceps'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Igual que la extensión normal, una pierna cada vez.', 'Apunta el peso de una pierna.', 'Haz las mismas reps con cada pierna.'],
  },
  {
    slug: 'hip-thrust-maquina', name: 'Hip thrust en máquina', primary: ['gluteos'], secondary: ['isquiotibiales'],
    equipment: 'maquina', category: 'secundario',
    description: ['Parte alta de la espalda apoyada, pies firmes.', 'Sube la cadera apretando glúteos, sin arquear la zona lumbar.', 'Baja controlado.'],
  },
  {
    slug: 'pull-through-polea', name: 'Pull-through en polea', primary: ['gluteos'], secondary: ['isquiotibiales'],
    equipment: 'polea', category: 'secundario',
    description: ['De espaldas a la polea baja, cuerda entre las piernas.', 'Lleva la cadera atrás con la espalda recta.', 'Extiende la cadera apretando glúteos.'],
  },
  {
    slug: 'gemelos-sentado', name: 'Gemelos sentado', primary: ['gemelos'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Puntas en el borde, almohadilla sobre los muslos.', 'Baja hasta notar estiramiento.', 'Sube al máximo y aguanta un segundo.'],
  },
  {
    slug: 'gemelos-de-pie-maquina', name: 'Elevación de gemelos de pie en máquina', primary: ['gemelos'], secondary: [],
    equipment: 'maquina', category: 'aislamiento',
    description: ['Rodillas casi estiradas, puntas en el borde.', 'Recorrido completo: abajo estira, arriba aprieta.', 'Sin rebotes.'],
  },
  // TORSO
  {
    slug: 'jalon-agarre-neutro', name: 'Jalón con agarre neutro', primary: ['espalda'], secondary: ['biceps'],
    equipment: 'polea', category: 'secundario',
    description: ['Agarre con palmas enfrentadas.', 'Tira hacia la parte alta del pecho con el pecho alto.', 'Sube controlando hasta estirar.'],
  },
  {
    slug: 'jalon-agarre-estrecho', name: 'Jalón con agarre estrecho', primary: ['espalda'], secondary: ['biceps'],
    equipment: 'polea', category: 'secundario',
    description: ['Manos juntas, ligera inclinación atrás.', 'Lleva los codos hacia las costillas.', 'Sube despacio hasta estirar.'],
  },
];
