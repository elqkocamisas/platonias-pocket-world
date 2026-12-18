import { BANCO_PREGUNTAS, FILOSOFIAS, type Filosofia, type Pregunta } from "@/lib/lagrange";

import type { AcademyCourse, AcademyLesson } from "./types";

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

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function questionsFor(philosophy: Filosofia, questions: readonly Pregunta[]): Pregunta[] {
  const axis = normalize(philosophy.id);
  const matching = questions.filter((question) => normalize(question.eje) === axis);
  const pool = matching.length > 0 ? matching : [...questions];
  if (pool.length === 0) return [];
  return [pool[0]!, pool[1] ?? pool[0]!, pool[2] ?? pool[0]!];
}

function lessonFromTemplate(
  philosophy: Filosofia,
  template: LessonTemplate,
  question: Pregunta | undefined,
): AcademyLesson {
  const prompt = question?.texto ?? template.fallbackPrompt;
  const reading = [
    `${philosophy.nombre} trabaja una idea central: ${philosophy.descripcion}.`,
    `Reglas de trabajo: ${philosophy.reglas.join(" · ")}.`,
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
  philosophies: readonly Filosofia[] = FILOSOFIAS,
  questions: readonly Pregunta[] = BANCO_PREGUNTAS,
): AcademyCourse[] {
  return philosophies.map((philosophy) => {
    const courseQuestions = questionsFor(philosophy, questions);
    const lessons = LESSON_TEMPLATES.map((template, index) =>
      lessonFromTemplate(philosophy, template, courseQuestions[index]),
    );
    return {
      id: philosophy.id,
      philosophyId: philosophy.id,
      title: philosophy.nombre,
      subtitle: `Academia ${philosophy.ambito} · nivel ${philosophy.dificultad}`,
      description: philosophy.descripcion,
      level: philosophy.dificultad,
      axis: philosophy.id,
      minutes: lessons.reduce((total, lesson) => total + lesson.minutes, 0),
      outcomes: [
        ...DEFAULT_OUTCOMES,
        `Reconocer el eje «${philosophy.id}» en una situación cotidiana.`,
      ],
      lessons,
    };
  });
}

export const ACADEMY_COURSES = buildAcademyCourses();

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
