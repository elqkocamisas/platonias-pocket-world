import type { StudySession } from "@/lib/academy/types";
import type { AcademyCourse, AcademyState } from "@/lib/academia/types";
import type { RagDocument } from "@/lib/rag";

export type PersonalDialogueSummary = {
  id: string;
  title: string;
  created_at: string;
};

export type PersonalDialogue = PersonalDialogueSummary & {
  philosophy_id: string;
  turns: unknown;
};

export type PersonalActivityItem = {
  id: string;
  kind: "document" | "dialogue" | "study";
  title: string;
  detail: string;
  occurredAt: string;
};

export function buildPersonalActivity(
  input: {
    documents: readonly RagDocument[];
    dialogues: readonly PersonalDialogueSummary[];
    sessions: readonly StudySession[];
    academyState?: AcademyState;
    courses?: readonly AcademyCourse[];
  },
  limit = 8,
): PersonalActivityItem[] {
  const safeLimit = Math.max(0, Math.floor(limit));
  if (safeLimit === 0) return [];

  const documents = input.documents.map((document) => ({
    id: `document-${document.id}`,
    kind: "document" as const,
    title: "Fuente añadida",
    detail: document.name,
    occurredAt: document.addedAt,
  }));
  const dialogues = input.dialogues.map((dialogue) => ({
    id: `dialogue-${dialogue.id}`,
    kind: "dialogue" as const,
    title: "Diálogo guardado",
    detail: dialogue.title,
    occurredAt: dialogue.created_at,
  }));
  const sessions = input.sessions.map((session) => ({
    id: `study-${session.id}`,
    kind: "study" as const,
    title: session.endedAt ? "Sesión de estudio completada" : "Sesión de estudio iniciada",
    detail: `${session.attempts} ${session.attempts === 1 ? "respuesta" : "respuestas"}`,
    occurredAt: session.endedAt ?? session.startedAt,
  }));

  const lessons: PersonalActivityItem[] = Object.values(
    input.academyState?.enrollments ?? {},
  ).flatMap((enrollment) => {
    const course = input.courses?.find((item) => item.id === enrollment.courseId);
    return [
      {
        id: `enrollment-${enrollment.courseId}`,
        kind: "study",
        title: "Inscripción en curso",
        detail: course?.title ?? enrollment.courseId,
        occurredAt: enrollment.enrolledAt,
      },
      ...Object.entries(enrollment.lessons).map(([lessonId, result]) => ({
        id: `lesson-${enrollment.courseId}-${lessonId}`,
        kind: "study" as const,
        title: "Módulo evaluado",
        detail: `${course?.lessons.find((lesson) => lesson.id === lessonId)?.title ?? lessonId} · ${result.score}/100`,
        occurredAt: result.completedAt,
      })),
    ];
  });

  return [...documents, ...dialogues, ...sessions, ...lessons]
    .sort(
      (left, right) =>
        right.occurredAt.localeCompare(left.occurredAt) || left.id.localeCompare(right.id),
    )
    .slice(0, safeLimit);
}
