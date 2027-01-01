import { describe, expect, it } from "vitest";

import type { StudySession } from "@/lib/academy/types";
import { buildPersonalActivity } from "@/lib/personal-area";
import type { RagDocument } from "@/lib/rag";

const document = {
  id: "doc-1",
  name: "Ensayo de prueba",
  addedAt: "2026-12-18T10:00:00.000Z",
} as RagDocument;

const session: StudySession = {
  id: "session-1",
  startedAt: "2026-12-18T11:00:00.000Z",
  endedAt: "2026-12-18T12:00:00.000Z",
  questionIds: [],
  attempts: 1,
  correct: 1,
  partial: 0,
  incorrect: 0,
};

describe("Actividad del espacio personal", () => {
  it("ordena documentos, diálogos y sesiones por la actividad más reciente", () => {
    const items = buildPersonalActivity({
      documents: [document],
      dialogues: [
        { id: "dialogue-1", title: "Sobre la libertad", created_at: "2026-12-18T11:30:00.000Z" },
      ],
      sessions: [session],
    });

    expect(items.map((item) => item.id)).toEqual([
      "study-session-1",
      "dialogue-dialogue-1",
      "document-doc-1",
    ]);
    expect(items[0]?.occurredAt).toBe("2026-12-18T12:00:00.000Z");
  });

  it("limita el resumen sin alterar los datos guardados", () => {
    const items = buildPersonalActivity(
      {
        documents: [document],
        dialogues: [
          { id: "dialogue-1", title: "Sobre la libertad", created_at: "2026-12-18T11:30:00.000Z" },
        ],
        sessions: [session],
      },
      2,
    );

    expect(items).toHaveLength(2);
    expect(items.some((item) => item.kind === "document")).toBe(false);
  });
});

describe("Actividad de la academia privada", () => {
  it("reúne la inscripción y los módulos de la cuenta actual", () => {
    const items = buildPersonalActivity({
      documents: [],
      dialogues: [],
      sessions: [],
      academyState: {
        version: 1,
        enrollments: {
          pau: {
            courseId: "pau",
            enrolledAt: "2026-12-21T10:00:00.000Z",
            updatedAt: "2026-12-21T11:00:00.000Z",
            lessons: {
              lectura: {
                completedAt: "2026-12-21T11:00:00.000Z",
                score: 90,
                verdict: "correct",
                answerPreview: "",
                matched: [],
                missing: [],
              },
            },
          },
        },
      },
    });
    expect(items.map((item) => item.id)).toEqual(["lesson-pau-lectura", "enrollment-pau"]);
    expect(items[0]?.detail).toBe("lectura · 90/100");
    expect(buildPersonalActivity({ documents: [], dialogues: [], sessions: [] })).toEqual([]);
  });
});
