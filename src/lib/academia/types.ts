export type LessonVerdict = "correct" | "partial" | "incorrect";

export type AcademyTrack = "pau" | "cursos" | "oposiciones";

export type AcademyLesson = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  focus: string;
  reading: string[];
  prompt: string;
  rubric: string[];
  minWords: number;
};

export type AcademyCourse = {
  id: string;
  disciplineId: string;
  track: AcademyTrack;
  title: string;
  subtitle: string;
  description: string;
  level: string;
  axis: string;
  minutes: number;
  outcomes: string[];
  lessons: AcademyLesson[];
};

export type LessonEvaluation = {
  verdict: LessonVerdict;
  score: number;
  matched: string[];
  missing: string[];
  feedback: string;
  words: number;
  grounded: boolean;
  groundingMatched: string[];
  groundingMissing: string[];
};

export type LessonResult = {
  completedAt: string;
  score: number;
  verdict: LessonVerdict;
  answerPreview: string;
  matched: string[];
  missing: string[];
};

export type CourseEnrollment = {
  courseId: string;
  enrolledAt: string;
  updatedAt: string;
  lessons: Record<string, LessonResult>;
};

export type AcademyState = {
  version: 1;
  enrollments: Record<string, CourseEnrollment>;
};

export type CourseProgress = {
  enrolled: boolean;
  completed: number;
  total: number;
  percent: number;
  averageScore: number;
  nextLesson: AcademyLesson | null;
  completedAll: boolean;
};

export const ACADEMY_STATE_KEY = "__academia__";
export const ACADEMY_STATE_TITLE = "Progreso de academia";
