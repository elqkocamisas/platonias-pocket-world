import { beforeEach, describe, expect, it } from "vitest";

import {
  createStudySession,
  evaluateAnswer,
  qualityFromEvaluation,
  recordSessionAttempt,
  scheduleReview,
  updateGapProfile,
  type Attempt,
} from "@/lib/academy";
import {
  loadAcademyData,
  resetAcademyStoreForTests,
  saveStudyAttempt,
  syncAcademyContent,
} from "@/lib/academy-store";
import { chunkText, type RagDocument } from "@/lib/rag";

function makeDocument(): RagDocument {
  const text = `# Miedo y autoridad

El miedo a la autoridad organiza la obediencia. Quien teme el castigo obedece sin preguntar.`;

  const chunks = chunkText(text).map((piece, index) => ({
    id: `doc-miedo:${index}`,
    docId: "doc-miedo",
    docName: "Sobre el miedo",
    index,
    text: piece,
  }));

  return {
    id: "doc-miedo",
    name: "Sobre el miedo",
    kind: "texto",
    size: text.length,
    chars: text.length,
    addedAt: "2026-01-01T00:00:00.000Z",
    active: true,
    chunks,
  };
}

beforeEach(() => {
  resetAcademyStoreForTests();
});

describe("academia: almacenamiento local", () => {
  it("sincroniza conceptos y preguntas sin tocar el corpus", async () => {
    const document = makeDocument();
    const content = await syncAcademyContent([document]);
    const stored = await loadAcademyData();

    expect(content.concepts.length).toBeGreaterThan(0);
    expect(content.questions.length).toBeGreaterThan(0);
    expect(stored.concepts).toHaveLength(content.concepts.length);
    expect(stored.questions).toHaveLength(content.questions.length);
    expect(stored.attempts).toHaveLength(0);
  });

  it("guarda intento, repaso, laguna y sesión de forma conjunta", async () => {
    const document = makeDocument();
    await syncAcademyContent([document]);
    const content = await loadAcademyData();
    const question = content.questions[0];
    expect(question).toBeDefined();
    if (!question) return;

    const now = new Date("2026-01-01T00:00:00.000Z");
    const evaluation = evaluateAnswer("El miedo a la autoridad.", question);
    const review = scheduleReview(question.id, undefined, qualityFromEvaluation(evaluation), now);
    const gap = updateGapProfile(undefined, question, evaluation, now);
    const session = recordSessionAttempt(
      createStudySession("session-1", [question.id], now),
      question.id,
      evaluation,
    );
    const attempt: Attempt = {
      id: "attempt-1",
      questionId: question.id,
      conceptId: question.conceptId,
      sessionId: session.id,
      answer: "El miedo a la autoridad.",
      evaluation,
      createdAt: now.toISOString(),
    };

    await saveStudyAttempt({ attempt, review, gap, session });
    const stored = await loadAcademyData();

    expect(stored.attempts).toHaveLength(1);
    expect(stored.reviews).toHaveLength(1);
    expect(stored.gaps).toHaveLength(1);
    expect(stored.sessions).toHaveLength(1);
    expect(stored.sessions[0]?.attempts).toBe(1);
  });
});
