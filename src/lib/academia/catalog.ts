import { BANCO_PREGUNTAS, DISCIPLINAS, type Disciplina, type Pregunta } from "@/lib/lagrange";

import type { AcademyCourse, AcademyLesson, AcademyTrack } from "./types";

type LessonTemplate = {
  id: string;
  title: string;
  summary: string;
  focus: string;
  minutes: number;
  minWords: number;
  fallbackPrompt: string;
  rubric: string[];
  instruction: string;
};

const LESSON_TEMPLATES: readonly LessonTemplate[] = [
  {
    id: "nombrar",
    title: "Nombrar el mecanismo",
    summary: "Pasar de una impresión difusa a una escena concreta.",
    focus: "Observar y describir",
    minutes: 25,
    minWords: 45,
    fallbackPrompt: "¿Qué situación concreta te hizo sentir que algo no encajaba?",
    rubric: ["situación", "concreta", "ejemplo", "porque", "quién"],
    instruction:
      "Escribe una escena concreta, no una opinión general. Incluye quién estaba, qué se dijo y qué se evitó decir.",
  },
  {
    id: "seguir",
    title: "Seguir el poder",
    summary: "Rastrear quién gana, quién paga y qué norma sostiene la escena.",
    focus: "Analizar y conectar",
    minutes: 30,
    minWords: 55,
    fallbackPrompt: "¿A quién beneficia que ese mecanismo siga funcionando?",
    rubric: ["poder", "beneficio", "coste", "norma", "institución", "mecanismo"],
    instruction:
      "Analiza la escena anterior. No busques un culpable individual: busca la norma, la institución o la costumbre que hace que eso parezca normal.",
  },
  {
    id: "aplicar",
    title: "Aplicar y decidir",
    summary: "Convertir el análisis en una decisión pequeña y verificable.",
    focus: "Decidir y actuar",
    minutes: 35,
    minWords: 65,
    fallbackPrompt: "¿Qué harías distinto la próxima vez que aparezca esa situación?",
    rubric: ["haría", "podría", "decidir", "cambiar", "consecuencia"],
    instruction:
      "Propón una acción concreta para la próxima vez. Debe ser algo que puedas hacer tú, no una exigencia abstracta a los demás.",
  },
] as const;

const DEFAULT_OUTCOMES = [
  "Describir un mecanismo con ejemplos concretos.",
  "Distinguir entre lo que se dice y lo que se sostiene con silencios.",
  "Diseñar una acción pequeña y verificable.",
];

export const ACADEMY_TRACKS: readonly {
  id: AcademyTrack;
  label: string;
  title: string;
  description: string;
}[] = [
  {
    id: "pau",
    label: "PAU",
    title: "Prepara la PAU con criterio",
    description: "Comprende, practica y aprende a expresar lo que sabes en el examen.",
  },
  {
    id: "cursos",
    label: "Cursos",
    title: "Cursos para seguir creciendo",
    description: "Itinerarios breves de pensamiento crítico, lectura y aprendizaje autónomo.",
  },
  {
    id: "oposiciones",
    label: "Oposiciones",
    title: "Un método para tu oposición",
    description: "Organiza el temario, entrena la respuesta y consolida cada repaso.",
  },
];

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function questionsFor(discipline: Disciplina, questions: readonly Pregunta[]): Pregunta[] {
  const axis = normalize(discipline.id);
  const matching = questions.filter((question) => normalize(question.eje) === axis);
  const pool = matching.length > 0 ? matching : [...questions];
  if (pool.length === 0) return [];
  return [pool[0]!, pool[1] ?? pool[0]!, pool[2] ?? pool[0]!];
}

function lessonFromTemplate(
  discipline: Disciplina,
  template: LessonTemplate,
  question: Pregunta | undefined,
): AcademyLesson {
  const prompt = question?.texto ?? template.fallbackPrompt;
  const reading = [
    `${discipline.nombre} trabaja una idea central: ${discipline.descripcion}.`,
    `Reglas de trabajo: ${discipline.reglas.join(" · ")}.`,
    `Pregunta rectora de este módulo: ${prompt}`,
    template.instruction,
  ];

  return {
    id: template.id,
    title: template.title,
    summary: template.summary,
    minutes: template.minutes,
    focus: template.focus,
    reading,
    prompt,
    rubric: template.rubric,
    minWords: template.minWords,
  };
}

export function buildAcademyCourses(
  disciplines: readonly Disciplina[] = DISCIPLINAS,
  questions: readonly Pregunta[] = BANCO_PREGUNTAS,
): AcademyCourse[] {
  return disciplines.map((discipline) => {
    const courseQuestions = questionsFor(discipline, questions);
    const lessons = LESSON_TEMPLATES.map((template, index) =>
      lessonFromTemplate(discipline, template, courseQuestions[index]),
    );
    return {
      id: discipline.id,
      disciplineId: discipline.id,
      track: "cursos",
      title: discipline.nombre,
      subtitle: `${discipline.ambito} · nivel ${discipline.dificultad}`,
      description: discipline.descripcion,
      level: discipline.dificultad,
      axis: discipline.id,
      minutes: lessons.reduce((total, lesson) => total + lesson.minutes, 0),
      outcomes: [
        ...DEFAULT_OUTCOMES,
        `Reconocer el eje «${discipline.id}» en una situación cotidiana.`,
      ],
      lessons,
    };
  });
}

export const TEACHING_COURSES: readonly AcademyCourse[] = [
  {
    id: "pau-comentario",
    disciplineId: "pau-comentario",
    track: "pau",
    title: "Comentario de texto y argumentación",
    subtitle: "PAU · Competencia transversal",
    description:
      "Aprende a leer un texto, ordenar sus conceptos y defender una interpretación con argumentos.",
    level: "PAU",
    axis: "comentario",
    minutes: 105,
    outcomes: [
      "Identificar la tesis y los conceptos centrales de un texto.",
      "Construir una argumentación con tesis, razones y ejemplo.",
      "Revisar una respuesta con criterios de examen.",
    ],
    lessons: [
      {
        id: "analizar-texto",
        title: "Comentar un texto y detectar su tesis",
        summary: "Distinguir tesis, argumentos y conceptos antes de redactar.",
        minutes: 30,
        focus: "Comprensión y análisis",
        reading: [
          "Un comentario de texto no es un resumen. Empieza formulando la tesis con tus propias palabras y sitúa el pasaje dentro de la obra o del problema que aborda.",
          "Después reconoce los conceptos que sostienen la tesis. Explica qué significan en ese autor y evita sustituirlos por definiciones generales de diccionario.",
          "Cierra el análisis relacionando cada argumento con la idea que pretende justificar. Si un párrafo no cumple esa función, probablemente todavía no lo has comprendido.",
        ],
        prompt:
          "Explica cómo analizarías un texto sobre la libertad: formula una posible tesis, dos conceptos que debes definir y la relación que buscarías entre sus argumentos.",
        rubric: ["tesis", "conceptos", "libertad", "argumentos", "relación"],
        minWords: 60,
      },
      {
        id: "argumentar",
        title: "Construir una argumentación",
        summary: "Convertir lo comprendido en una respuesta propia y defendible.",
        minutes: 35,
        focus: "Argumentación",
        reading: [
          "Argumentar es ofrecer razones que permitan aceptar, matizar o rechazar una tesis. La opinión inicial solo es el punto de partida.",
          "Una estructura útil presenta tu postura, desarrolla una razón, la ilustra con un ejemplo y considera una objeción razonable antes de responderla.",
          "La conclusión debe seguirse de lo anterior. No introduzcas un tema nuevo ni repitas literalmente la primera frase.",
        ],
        prompt:
          "Defiende o matiza esta afirmación: «Conocer nuestras limitaciones nos hace más libres». Incluye una postura, una razón, un ejemplo y una posible objeción.",
        rubric: ["postura", "razón", "ejemplo", "objeción", "libertad"],
        minWords: 70,
      },
      {
        id: "simulacro",
        title: "Revisar como en el examen",
        summary: "Detectar qué responde a la pregunta y qué solo ocupa espacio.",
        minutes: 40,
        focus: "Práctica de examen",
        reading: [
          "Antes de escribir, subraya el verbo de la consigna: explicar, comparar, comentar o argumentar exigen productos distintos.",
          "Reserva unos minutos para revisar si la tesis aparece, si cada párrafo aporta una función y si los conceptos se han explicado con precisión.",
          "La última lectura corrige concordancia, puntuación y repeticiones, pero no debe sustituir la revisión del contenido.",
        ],
        prompt:
          "Diseña una lista de revisión final para tu respuesta de comentario de texto. Explica qué comprobarás en contenido, estructura y expresión, y por qué cada revisión puede mejorar la nota.",
        rubric: ["contenido", "estructura", "expresión", "tesis", "revisión"],
        minWords: 65,
      },
    ],
  },
  {
    id: "pau-lengua",
    disciplineId: "pau-lengua",
    track: "pau",
    title: "Lengua y comentario de texto",
    subtitle: "PAU · Materia común",
    description:
      "Entrena el tema, la estructura y el comentario lingüístico con un procedimiento claro y revisable.",
    level: "PAU",
    axis: "lengua",
    minutes: 100,
    outcomes: [
      "Formular el tema sin copiar el título ni una frase del texto.",
      "Justificar la estructura por cambios de contenido.",
      "Relacionar los recursos lingüísticos con su efecto comunicativo.",
    ],
    lessons: [
      {
        id: "tema-estructura",
        title: "Tema y estructura",
        summary: "Comprender el conjunto antes de comentar los detalles.",
        minutes: 30,
        focus: "Lectura global",
        reading: [
          "El tema formula de manera breve y abstracta aquello de lo que trata el texto. El resumen, en cambio, recoge sus ideas principales de forma ordenada.",
          "Para dividir el texto, busca cambios reales de contenido o de intención. Cada parte debe poder justificarse con una idea propia.",
          "La estructura no depende solo de los párrafos tipográficos: dos párrafos pueden cumplir una misma función y uno solo puede contener un cambio relevante.",
        ],
        prompt:
          "Explica el procedimiento que seguirías para formular el tema y dividir un artículo de opinión en tres partes. Incluye cómo justificarías cada división.",
        rubric: ["tema", "resumen", "estructura", "contenido", "partes"],
        minWords: 60,
      },
      {
        id: "comentario-linguistico",
        title: "Comentar recursos lingüísticos",
        summary: "Pasar de identificar una forma a explicar para qué sirve.",
        minutes: 35,
        focus: "Análisis lingüístico",
        reading: [
          "Nombrar una metáfora, un sustantivo o un conector es solo el primer paso. El comentario debe explicar qué efecto produce en ese fragmento concreto.",
          "Selecciona rasgos representativos y relaciónalos con el tipo de texto, su finalidad y la postura del emisor.",
          "Evita listas inconexas: agrupa los fenómenos por su contribución a la organización, la argumentación o la expresividad.",
        ],
        prompt:
          "Redacta un ejemplo de comentario sobre un conector adversativo y una metáfora. No basta con definirlos: explica su función y el efecto que producirían en un artículo de opinión.",
        rubric: ["conector", "metáfora", "función", "efecto", "opinión"],
        minWords: 65,
      },
      {
        id: "revisar-examen",
        title: "Ganar precisión al revisar",
        summary: "Corregir contenido, terminología y coherencia antes de entregar.",
        minutes: 35,
        focus: "Revisión",
        reading: [
          "Una buena respuesta utiliza terminología precisa sin convertir cada frase en una definición escolar.",
          "Comprueba que las afirmaciones sobre el texto puedan señalarse en un fragmento y que las citas breves apoyen tu explicación.",
          "Revisa también los enlaces entre párrafos: el lector debe entender por qué cada explicación aparece en ese lugar.",
        ],
        prompt:
          "Propón una revisión en tres pasadas para un comentario de texto: una de contenido, otra de análisis lingüístico y otra de redacción. Justifica qué error detecta cada una.",
        rubric: ["contenido", "lingüístico", "redacción", "error", "revisión"],
        minWords: 65,
      },
    ],
  },
  {
    id: "oposiciones-metodo",
    disciplineId: "oposiciones-metodo",
    track: "oposiciones",
    title: "Método de estudio para oposiciones",
    subtitle: "Oposiciones · Planificación y consolidación",
    description:
      "Convierte un temario extenso en un sistema semanal de estudio, recuperación y revisión.",
    level: "Inicial",
    axis: "método",
    minutes: 95,
    outcomes: [
      "Diagnosticar el dominio real de cada tema.",
      "Diseñar una semana sostenible con objetivos observables.",
      "Alternar lectura, recuperación activa y repaso espaciado.",
    ],
    lessons: [
      {
        id: "diagnosticar",
        title: "Diagnosticar antes de planificar",
        summary: "Distinguir lo reconocido de lo que realmente puedes recuperar.",
        minutes: 25,
        focus: "Autoevaluación",
        reading: [
          "Releer produce familiaridad, pero no demuestra que puedas explicar un tema sin apoyos. El diagnóstico inicial debe incluir una recuperación activa.",
          "Clasifica cada epígrafe por dominio y por peso en la prueba. Así podrás decidir prioridades sin confundir dificultad con importancia.",
          "Registra también el tipo de error: desconocimiento, confusión conceptual, olvido de precisiones o falta de práctica.",
        ],
        prompt:
          "Describe cómo diagnosticarías tres temas de tu temario. Explica la prueba que harías, los criterios de dominio y qué errores registrarías.",
        rubric: ["recuperación", "dominio", "criterios", "errores", "temas"],
        minWords: 60,
      },
      {
        id: "planificar",
        title: "Diseñar una semana sostenible",
        summary: "Repartir el trabajo sin depender de jornadas imposibles.",
        minutes: 35,
        focus: "Planificación",
        reading: [
          "Una semana útil combina temas nuevos, consolidación y descanso. Planificar solo lectura acumula reconocimiento, pero retrasa la comprobación del aprendizaje.",
          "Define objetivos observables: explicar un epígrafe sin mirar, completar un test o resolver un supuesto son metas más claras que «estudiar dos horas».",
          "Deja margen para lo imprevisto y revisa el plan al terminar la semana. Ajustar no es fallar: es usar evidencia para mejorar el sistema.",
        ],
        prompt:
          "Diseña una semana con cinco sesiones. Incluye estudio nuevo, recuperación activa, repaso y descanso, y formula un objetivo observable para cada sesión.",
        rubric: ["semanal", "recuperación", "repaso", "descanso", "objetivo"],
        minWords: 70,
      },
      {
        id: "repasar",
        title: "Repasar con evidencia",
        summary: "Decidir el siguiente repaso a partir de lo que falla.",
        minutes: 35,
        focus: "Consolidación",
        reading: [
          "El repaso espaciado necesita intervalos, pero también contenido adaptado. No todos los temas requieren la misma frecuencia.",
          "Después de cada intento, separa aciertos seguros de respuestas dudosas. Un acierto por azar todavía necesita trabajo.",
          "Utiliza una ficha breve con fecha, errores y próxima acción. El registro sirve para decidir, no para acumular estadísticas.",
        ],
        prompt:
          "Explica qué registro llevarías después de un test y cómo decidirías cuándo repetir un tema. Incluye aciertos seguros, dudas, errores y próxima revisión.",
        rubric: ["registro", "aciertos", "dudas", "errores", "revisión"],
        minWords: 65,
      },
    ],
  },
  {
    id: "oposiciones-test",
    disciplineId: "oposiciones-test",
    track: "oposiciones",
    title: "Entrenamiento de test y supuestos",
    subtitle: "Oposiciones · Práctica deliberada",
    description:
      "Mejora la lectura de preguntas, el descarte de opciones y la gestión del tiempo con análisis posterior.",
    level: "Intermedio",
    axis: "práctica",
    minutes: 100,
    outcomes: [
      "Detectar qué exige exactamente cada consigna.",
      "Justificar el descarte sin responder por intuición.",
      "Convertir cada prueba en una guía de estudio posterior.",
    ],
    lessons: [
      {
        id: "leer-pregunta",
        title: "Leer la pregunta con precisión",
        summary: "Evitar errores que nacen antes de valorar las opciones.",
        minutes: 30,
        focus: "Comprensión de consignas",
        reading: [
          "Los negativos, las cuantificaciones y las expresiones de exclusión cambian por completo una pregunta. Identifícalos antes de comparar opciones.",
          "Reformula la consigna con tus palabras y anticipa qué tipo de información necesitas. Así reduces la influencia de alternativas que solo parecen familiares.",
          "Si una palabra te resulta ambigua, decide con el resto del enunciado y evita inventar una interpretación que no está escrita.",
        ],
        prompt:
          "Explica tu procedimiento al leer una pregunta que pide señalar «la opción incorrecta». Incluye qué marcas, qué reformulas y cómo evitas responder por familiaridad.",
        rubric: ["incorrecta", "consigna", "reformular", "opciones", "familiaridad"],
        minWords: 60,
      },
      {
        id: "descartar-opciones",
        title: "Descartar con una razón",
        summary: "Hacer visible el criterio que separa cada alternativa.",
        minutes: 35,
        focus: "Resolución razonada",
        reading: [
          "Descartar no es sentir que una opción no encaja. Busca una razón concreta: contradice una definición, intercambia sujetos, altera un plazo o generaliza sin permiso.",
          "Cuando dos opciones parecen válidas, vuelve a la consigna y compara exactamente el mismo criterio en ambas.",
          "En la revisión posterior, explica también por qué las alternativas incorrectas resultan atractivas. Ahí suele estar la confusión que debes estudiar.",
        ],
        prompt:
          "Describe cómo resolverías una pregunta con dos opciones muy parecidas. Explica el criterio común que aplicarías y cómo registrarías la confusión después.",
        rubric: ["criterio", "opciones", "consigna", "razón", "confusión"],
        minWords: 65,
      },
      {
        id: "gestionar-tiempo",
        title: "Gestionar tiempo y revisión",
        summary: "Distribuir el esfuerzo sin convertir la prisa en una estrategia.",
        minutes: 35,
        focus: "Simulacro y análisis",
        reading: [
          "Un simulacro debe parecerse a la prueba real en tiempo y condiciones, pero su valor principal aparece en el análisis posterior.",
          "Marca las preguntas dudosas sin detener demasiado el recorrido. Reserva una revisión final y mantén un criterio estable para cambiar respuestas.",
          "Clasifica el resultado por tiempo, conocimiento y lectura. Cada tipo de incidencia necesita una intervención distinta.",
        ],
        prompt:
          "Diseña la revisión de un simulacro: explica cómo analizarás errores de conocimiento, errores de lectura y problemas de tiempo, y qué acción seguirá a cada uno.",
        rubric: ["simulacro", "conocimiento", "lectura", "tiempo", "acción"],
        minWords: 70,
      },
    ],
  },
];

export const ACADEMY_COURSES = buildAcademyCourses();
export const ACADEMY_CATALOG: readonly AcademyCourse[] = [...TEACHING_COURSES, ...ACADEMY_COURSES];

export function buildTeachingCatalog(
  disciplines: readonly Disciplina[] = DISCIPLINAS,
  questions: readonly Pregunta[] = BANCO_PREGUNTAS,
): AcademyCourse[] {
  return [...TEACHING_COURSES, ...buildAcademyCourses(disciplines, questions)];
}

export function findCourse(
  courses: readonly AcademyCourse[],
  courseId: string,
): AcademyCourse | undefined {
  return courses.find((course) => course.id === courseId);
}

export function findLesson(course: AcademyCourse, lessonId: string): AcademyLesson | undefined {
  return course.lessons.find((lesson) => lesson.id === lessonId);
}

export function totalLessons(courses: readonly AcademyCourse[]): number {
  return courses.reduce((total, course) => total + course.lessons.length, 0);
}
