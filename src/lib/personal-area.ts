import type { StudySession } from "@/lib/academy/types";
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

  return [...documents, ...dialogues, ...sessions]
    .sort(
      (left, right) =>
        right.occurredAt.localeCompare(left.occurredAt) || left.id.localeCompare(right.id),
    )
    .slice(0, safeLimit);
}
