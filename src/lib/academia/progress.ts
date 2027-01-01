import type {
  AcademyCourse,
  AcademyLesson,
  AcademyState,
  CourseEnrollment,
  CourseProgress,
  LessonEvaluation,
  LessonResult,
  LessonVerdict,
} from "./types";

export const EMPTY_ACADEMY_STATE: AcademyState = { version: 1, enrollments: {} };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseResult(value: unknown): LessonResult | null {
  if (!isRecord(value)) return null;
  if (typeof value["completedAt"] !== "string") return null;
  if (typeof value["score"] !== "number" || !Number.isFinite(value["score"])) return null;
  const verdict = value["verdict"];
  if (verdict !== "correct" && verdict !== "partial" && verdict !== "incorrect") return null;
  return {
    completedAt: value["completedAt"],
    score: Math.max(0, Math.min(100, Math.round(value["score"]))),
    verdict,
    answerPreview: typeof value["answerPreview"] === "string" ? value["answerPreview"] : "",
    matched: Array.isArray(value["matched"])
      ? value["matched"].filter((item): item is string => typeof item === "string")
      : [],
    missing: Array.isArray(value["missing"])
      ? value["missing"].filter((item): item is string => typeof item === "string")
      : [],
  };
}

function parseEnrollment(courseId: string, value: unknown): CourseEnrollment | null {
  if (!isRecord(value)) return null;
  const lessons: Record<string, LessonResult> = {};
  if (isRecord(value["lessons"])) {
    for (const [lessonId, lessonValue] of Object.entries(value["lessons"])) {
      const parsed = parseResult(lessonValue);
      if (parsed) lessons[lessonId] = parsed;
    }
  }
  const now = new Date(0).toISOString();
  return {
    courseId,
    enrolledAt: typeof value["enrolledAt"] === "string" ? value["enrolledAt"] : now,
    updatedAt: typeof value["updatedAt"] === "string" ? value["updatedAt"] : now,
    lessons,
  };
}

export function parseAcademyState(value: unknown): AcademyState {
  if (typeof value === "string") {
    try {
      return parseAcademyState(JSON.parse(value));
    } catch {
      return EMPTY_ACADEMY_STATE;
    }
  }
  if (!isRecord(value) || value["version"] !== 1 || !isRecord(value["enrollments"])) {
    return EMPTY_ACADEMY_STATE;
  }
  const enrollments: Record<string, CourseEnrollment> = {};
  for (const [courseId, enrollmentValue] of Object.entries(value["enrollments"])) {
    const parsed = parseEnrollment(courseId, enrollmentValue);
    if (parsed) enrollments[courseId] = parsed;
  }
  return { version: 1, enrollments };
}

export function hasEnrollments(state: AcademyState): boolean {
  return Object.keys(state.enrollments).length > 0;
}

export function enrollInCourse(
  state: AcademyState,
  courseId: string,
  now = new Date().toISOString(),
): AcademyState {
  if (state.enrollments[courseId]) return state;
  return {
    version: 1,
    enrollments: {
      ...state.enrollments,
      [courseId]: {
        courseId,
        enrolledAt: now,
        updatedAt: now,
        lessons: {},
      },
    },
  };
}

export function recordLessonResult(
  state: AcademyState,
  courseId: string,
  lessonId: string,
  result: LessonResult,
  now = new Date().toISOString(),
): AcademyState {
  const enrollment = state.enrollments[courseId] ?? {
    courseId,
    enrolledAt: now,
    updatedAt: now,
    lessons: {},
  };
  return {
    version: 1,
    enrollments: {
      ...state.enrollments,
      [courseId]: {
        ...enrollment,
        updatedAt: now,
        lessons: {
          ...enrollment.lessons,
          [lessonId]: result,
        },
      },
    },
  };
}

export function courseProgress(course: AcademyCourse, state: AcademyState): CourseProgress {
  const enrollment = state.enrollments[course.id];
  if (!enrollment) {
    return {
      enrolled: false,
      completed: 0,
      total: course.lessons.length,
      percent: 0,
      averageScore: 0,
      nextLesson: course.lessons[0] ?? null,
      completedAll: false,
    };
  }

  const isCompleted = (lesson: AcademyLesson) =>
    enrollment.lessons[lesson.id]?.verdict === "correct";
  const completedLessons = course.lessons.filter(isCompleted);
  const scores = completedLessons
    .map((lesson) => enrollment.lessons[lesson.id]?.score)
    .filter((score): score is number => typeof score === "number");
  const completed = completedLessons.length;
  const total = course.lessons.length;
  return {
    enrolled: true,
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    averageScore:
      scores.length === 0
        ? 0
        : Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
    nextLesson: course.lessons.find((lesson) => !isCompleted(lesson)) ?? null,
    completedAll: total > 0 && completed === total,
  };
}

export function mergeAcademyStates(local: AcademyState, remote: AcademyState): AcademyState {
  const enrollments: Record<string, CourseEnrollment> = { ...local.enrollments };

  for (const [courseId, remoteEnrollment] of Object.entries(remote.enrollments)) {
    const localEnrollment = enrollments[courseId];
    if (!localEnrollment) {
      enrollments[courseId] = remoteEnrollment;
      continue;
    }
    const lessons = { ...localEnrollment.lessons };
    for (const [lessonId, remoteResult] of Object.entries(remoteEnrollment.lessons)) {
      const localResult = lessons[lessonId];
      if (!localResult || remoteResult.completedAt >= localResult.completedAt) {
        lessons[lessonId] = remoteResult;
      }
    }
    const remoteIsNewer = remoteEnrollment.updatedAt >= localEnrollment.updatedAt;
    enrollments[courseId] = {
      ...(remoteIsNewer ? remoteEnrollment : localEnrollment),
      lessons,
      updatedAt: remoteIsNewer ? remoteEnrollment.updatedAt : localEnrollment.updatedAt,
    };
  }

  return { version: 1, enrollments };
}

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function evaluateLesson(
  lesson: AcademyLesson,
  answer: string,
  grounding?: { terms: readonly string[]; source?: string | undefined },
): LessonEvaluation {
  const clean = answer.trim().slice(0, 6000);
  const normalized = normalizeAnswer(clean);
  const words = clean ? clean.split(/\s+/).length : 0;
  const matched = lesson.rubric.filter((term) => normalized.includes(normalizeAnswer(term)));
  const missing = lesson.rubric.filter((term) => !matched.includes(term));
  const groundingTerms = [
    ...new Set((grounding?.terms ?? []).filter((term) => term.trim().length > 0)),
  ];
  const groundingMatched = groundingTerms.filter((term) =>
    normalized.includes(normalizeAnswer(term)),
  );
  const groundingMissing = groundingTerms.filter((term) => !groundingMatched.includes(term));
  const grounded = groundingTerms.length > 0;
  const lengthScore = Math.min(1, words / lesson.minWords) * (grounded ? 30 : 35);
  const coverage = lesson.rubric.length === 0 ? 0 : matched.length / lesson.rubric.length;
  const groundingCoverage =
    groundingTerms.length === 0 ? 0 : groundingMatched.length / groundingTerms.length;
  const score = Math.round(
    lengthScore + coverage * (grounded ? 50 : 65) + groundingCoverage * (grounded ? 20 : 0),
  );
  const verdict: LessonVerdict =
    score >= 75 && words >= lesson.minWords && (!grounded || groundingMatched.length > 0)
      ? "correct"
      : score >= 50
        ? "partial"
        : "incorrect";

  let feedback: string;
  if (words === 0) {
    feedback = "Escribe una respuesta antes de cerrar el módulo.";
  } else if (words < lesson.minWords) {
    feedback = `Tu respuesta tiene ${words} palabras. Para cerrar el módulo necesitas al menos ${lesson.minWords}: añade una escena, un ejemplo o una consecuencia concreta.`;
  } else if (matched.length === 0) {
    feedback =
      "La respuesta es extensa, pero todavía no conecta con los criterios del módulo. Nombra el mecanismo, quién se beneficia y qué coste tiene.";
  } else if (missing.length > 0) {
    feedback = `Has conectado ${matched.length} de ${lesson.rubric.length} criterios. Para completar el análisis, incorpora: ${missing.slice(0, 4).join(", ")}.`;
  } else if (grounded && groundingMatched.length === 0) {
    feedback = `Has cubierto los criterios, pero todavía no has conectado tu respuesta con el pasaje${
      grounding?.source ? ` de «${grounding.source}»` : ""
    }. Cita una idea del texto y explica qué cambia en tu lectura.`;
  } else {
    feedback =
      "Has cubierto los criterios del módulo. La respuesta ya no es una opinión suelta: describe un mecanismo, un beneficio y una consecuencia.";
  }

  return {
    verdict,
    score,
    matched,
    missing,
    feedback,
    words,
    grounded,
    groundingMatched,
    groundingMissing,
  };
}

export function resultFromEvaluation(
  evaluation: LessonEvaluation,
  answer: string,
  now = new Date().toISOString(),
): LessonResult {
  return {
    completedAt: now,
    score: evaluation.score,
    verdict: evaluation.verdict,
    answerPreview: answer.trim().slice(0, 240),
    matched: evaluation.matched,
    missing: evaluation.missing,
  };
}

export function certificateCode(courseId: string, userId: string): string {
  const course = courseId
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  const user = userId
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  return `LGR-${course}-${user}`;
}
