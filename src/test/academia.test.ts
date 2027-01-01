import { describe, expect, it } from "vitest";

import {
  ACADEMY_CATALOG,
  ACADEMY_COURSES,
  buildAcademyCourses,
  findCourse,
  findLesson,
  totalLessons,
} from "@/lib/academia/catalog";
import {
  EMPTY_ACADEMY_STATE,
  certificateCode,
  courseProgress,
  enrollInCourse,
  evaluateLesson,
  mergeAcademyStates,
  parseAcademyState,
  recordLessonResult,
  resultFromEvaluation,
} from "@/lib/academia/progress";
import { ACADEMY_STATE_KEY, type AcademyState } from "@/lib/academia/types";
import { BANCO_PREGUNTAS, DISCIPLINAS, normalizeDisciplineRow } from "@/lib/lagrange";

const COURSE = ACADEMY_COURSES[0]!;
const LESSON = COURSE.lessons[0]!;

function completeCourse(state: AcademyState, courseId = COURSE.id): AcademyState {
  let next = state;
  for (const lesson of COURSE.lessons) {
    const answer = `${lesson.rubric.join(" ")} ${"contexto ".repeat(lesson.minWords)}`;
    const evaluation = evaluateLesson(lesson, answer);
    next = recordLessonResult(
      next,
      courseId,
      lesson.id,
      resultFromEvaluation(evaluation, lesson.rubric.join(" "), "2026-01-01T00:00:00.000Z"),
      "2026-01-01T00:00:00.000Z",
    );
  }
  return next;
}

describe("academia: catálogo", () => {
  it("construye un curso por disciplina con tres módulos", () => {
    expect(ACADEMY_COURSES).toHaveLength(DISCIPLINAS.length);
    for (const course of ACADEMY_COURSES) {
      expect(course.lessons).toHaveLength(3);
      expect(new Set(course.lessons.map((lesson) => lesson.id)).size).toBe(3);
      expect(course.minutes).toBe(
        course.lessons.reduce((total, lesson) => total + lesson.minutes, 0),
      );
    }
    expect(totalLessons(ACADEMY_COURSES)).toBe(DISCIPLINAS.length * 3);
  });

  it("presenta disciplinas sin referencias a filosofía", () => {
    for (const disciplina of DISCIPLINAS) {
      expect(disciplina.nombre.toLowerCase()).not.toContain("filosof");
      expect(disciplina.descripcion.toLowerCase()).not.toContain("socrátic");
    }

    const normalized = normalizeDisciplineRow({
      id: "miedo",
      name: "Filosofía Crítica del Miedo",
      scope: "general",
      description: "Análisis socrático de los mecanismos de control.",
    });
    expect(normalized.name).toBe("Miedo y poder");
    expect(normalized.description).not.toContain("socrático");
  });

  it("incluye los itinerarios PAU y oposiciones sin vocabulario de filosofía", () => {
    for (const id of ["pau-comentario", "pau-lengua", "oposiciones-metodo", "oposiciones-test"]) {
      expect(findCourse(ACADEMY_CATALOG, id)).toBeDefined();
    }
    expect(JSON.stringify(ACADEMY_CATALOG).toLowerCase()).not.toContain("filosof");
  });

  it("reserva el identificador de progreso fuera del catálogo", () => {
    expect(ACADEMY_COURSES.some((course) => course.id === ACADEMY_STATE_KEY)).toBe(false);
  });

  it("usa las preguntas del eje y conserva ids estables", () => {
    const courses = buildAcademyCourses(DISCIPLINAS, BANCO_PREGUNTAS);
    expect(courses[0]?.id).toBe(DISCIPLINAS[0]?.id);
    expect(courses[0]?.lessons[0]?.id).toBe("nombrar");
    expect(findCourse(courses, courses[0]!.id)).toBe(courses[0]);
    expect(findLesson(courses[0]!, "nombrar")).toBe(courses[0]!.lessons[0]);
    expect(findCourse(courses, "no-existe")).toBeUndefined();
  });
});

describe("academia: evaluación", () => {
  it("pide más texto cuando la respuesta es demasiado corta", () => {
    const evaluation = evaluateLesson(LESSON, "No sé.");
    expect(evaluation.verdict).toBe("incorrect");
    expect(evaluation.words).toBe(2);
    expect(evaluation.feedback).toContain("al menos");
  });

  it("reconoce una respuesta que cubre todos los criterios", () => {
    const answer = `${LESSON.rubric.join(" ")} ${"contexto ".repeat(LESSON.minWords)}`;
    const evaluation = evaluateLesson(LESSON, answer);
    expect(evaluation.verdict).toBe("correct");
    expect(evaluation.score).toBe(100);
    expect(evaluation.missing).toHaveLength(0);
  });

  it("no cierra el módulo sin la extensión mínima aunque incluya todos los criterios", () => {
    const answer = `${LESSON.rubric.join(" ")} ${"contexto ".repeat(10)}`;
    const evaluation = evaluateLesson(LESSON, answer);
    expect(evaluation.words).toBeLessThan(LESSON.minWords);
    expect(evaluation.verdict).not.toBe("correct");
  });

  it("marca como parcial una respuesta que cubre parte del rubric", () => {
    const answer = `${LESSON.rubric.slice(0, 3).join(" ")} ${"contexto ".repeat(LESSON.minWords)}`;
    const evaluation = evaluateLesson(LESSON, answer);
    expect(evaluation.verdict).toBe("partial");
    expect(evaluation.missing).toHaveLength(LESSON.rubric.length - 3);
  });
});

describe("academia: progreso", () => {
  it("inscribe una sola vez y avanza módulo a módulo", () => {
    const enrolled = enrollInCourse(EMPTY_ACADEMY_STATE, COURSE.id, "2026-01-01T00:00:00.000Z");
    expect(enrolled).toBe(enrollInCourse(enrolled, COURSE.id));
    expect(courseProgress(COURSE, enrolled)).toMatchObject({
      enrolled: true,
      completed: 0,
      total: 3,
      percent: 0,
      nextLesson: COURSE.lessons[0],
      completedAll: false,
    });

    const evaluation = evaluateLesson(
      LESSON,
      `${LESSON.rubric.join(" ")} ${"contexto ".repeat(LESSON.minWords)}`,
    );
    const withLesson = recordLessonResult(
      enrolled,
      COURSE.id,
      LESSON.id,
      resultFromEvaluation(evaluation, LESSON.rubric.join(" ")),
      "2026-01-02T00:00:00.000Z",
    );
    expect(courseProgress(COURSE, withLesson)).toMatchObject({
      completed: 1,
      percent: 33,
      nextLesson: COURSE.lessons[1],
      completedAll: false,
    });
  });

  it("completa el curso y calcula media y certificado", () => {
    const completed = completeCourse(enrollInCourse(EMPTY_ACADEMY_STATE, COURSE.id));
    const progress = courseProgress(COURSE, completed);
    expect(progress.completed).toBe(3);
    expect(progress.percent).toBe(100);
    expect(progress.completedAll).toBe(true);
    expect(progress.averageScore).toBe(100);
    expect(progress.nextLesson).toBeNull();
    expect(certificateCode(COURSE.id, "user-123456")).toMatch(/^LGR-[A-Z0-9]{5,6}-[A-Z0-9]{5,6}$/);
  });

  it("conserva intentos fallidos sin emitir certificado y propone repetirlos", () => {
    let state = enrollInCourse(EMPTY_ACADEMY_STATE, COURSE.id);
    for (const lesson of COURSE.lessons) {
      state = recordLessonResult(
        state,
        COURSE.id,
        lesson.id,
        resultFromEvaluation(evaluateLesson(lesson, "No sé."), "No sé."),
      );
    }
    expect(Object.keys(state.enrollments[COURSE.id]!.lessons)).toHaveLength(3);
    expect(courseProgress(COURSE, state)).toMatchObject({
      completed: 0,
      completedAll: false,
      nextLesson: COURSE.lessons[0],
    });
    const answer = `${LESSON.rubric.join(" ")} ${"contexto ".repeat(LESSON.minWords)}`;
    state = recordLessonResult(
      state,
      COURSE.id,
      LESSON.id,
      resultFromEvaluation(evaluateLesson(LESSON, answer), answer),
    );
    expect(courseProgress(COURSE, state)).toMatchObject({
      completed: 1,
      completedAll: false,
      nextLesson: COURSE.lessons[1],
    });
  });

  it("fusiona estados locales y remotos sin perder el módulo más reciente", () => {
    const local = enrollInCourse(EMPTY_ACADEMY_STATE, COURSE.id, "2026-01-01T00:00:00.000Z");
    const remote = completeCourse(
      enrollInCourse(EMPTY_ACADEMY_STATE, COURSE.id, "2026-01-01T00:00:00.000Z"),
    );
    const merged = mergeAcademyStates(local, remote);
    expect(courseProgress(COURSE, merged).completed).toBe(3);
  });

  it("tolera estados corruptos o incompletos", () => {
    expect(parseAcademyState(null)).toEqual(EMPTY_ACADEMY_STATE);
    expect(parseAcademyState({ version: 2, enrollments: {} })).toEqual(EMPTY_ACADEMY_STATE);
    expect(
      parseAcademyState({ version: 1, enrollments: { [COURSE.id]: { lessons: {} } } }),
    ).toMatchObject({
      version: 1,
      enrollments: { [COURSE.id]: { courseId: COURSE.id, lessons: {} } },
    });
  });
});
