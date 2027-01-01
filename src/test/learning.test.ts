import { beforeEach, describe, expect, it } from "vitest";

import { buildExamQuestions } from "@/lib/learning/exam";
import { buildTutorSummary } from "@/lib/learning/report";
import {
  answerReviewItem,
  dueReviewItems,
  ensureLearningLoaded,
  ensureLearningSession,
  finishLearningAttempt,
  getLearningSnapshot,
  recordLearningTurn,
  resetLearningStoreForTests,
  startLearningAttempt,
} from "@/lib/learning/store";
import type { ExamAnswer } from "@/lib/learning/types";

const TURN_ANSWER =
  "La idea principal del texto es que el miedo organiza la obediencia en la vida pública.";

beforeEach(() => {
  resetLearningStoreForTests();
});

describe("flujo de aprendizaje del alumno", () => {
  it("abre un examen de 40 preguntas y 3 opciones al llegar a 40 intercambios", async () => {
    await ensureLearningLoaded();
    const session = await ensureLearningSession({
      documentId: "doc-1",
      documentName: "Apuntes de filosofía",
      materia: "Filosofía",
    });

    let readyBatchId: string | null = null;
    for (let index = 1; index <= 40; index += 1) {
      const saved = await recordLearningTurn({
        sessionId: session.id,
        question: `Pregunta ${index} sobre el miedo y la autoridad`,
        answer: `${TURN_ANSWER} Intercambio ${index}.`,
        sourceDocName: "Apuntes de filosofía",
        sourceQuote: `${TURN_ANSWER} Cita ${index}.`,
        sourceChunkIds: [`doc-1:${index}`],
        conceptTags: index % 2 === 0 ? ["Miedo"] : ["Autoridad"],
      });
      if (saved.readyBatchId) readyBatchId = saved.readyBatchId;
    }

    expect(readyBatchId).not.toBeNull();
    const state = getLearningSnapshot();
    const batch = state.batches.find((item) => item.id === readyBatchId);
    expect(batch?.status).toBe("ready");
    expect(batch?.turnCount).toBe(40);

    const questions = state.questions.filter((question) => question.batchId === readyBatchId);
    expect(questions).toHaveLength(40);
    for (const question of questions) {
      expect(question.options).toHaveLength(3);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThanOrEqual(2);
      expect(question.options[question.correctIndex]).toBeTruthy();
    }
  });

  it("cada bloque de 40 intercambios genera su propio examen sin repetir el anterior", async () => {
    const session = await ensureLearningSession({
      documentId: "dos-bloques",
      documentName: "Notas",
    });
    for (let index = 1; index <= 80; index += 1) {
      await recordLearningTurn({
        sessionId: session.id,
        question: `Pregunta del intercambio ${index}`,
        answer: `Respuesta original del intercambio ${index} con suficiente extensión.`,
      });
    }
    const state = getLearningSnapshot();
    expect(state.batches).toHaveLength(2);
    const first = state.batches[0]!;
    const second = state.batches[1]!;
    const firstIds = state.questions
      .filter((item) => item.batchId === first.id)
      .map((item) => item.sourceTurnId);
    const secondQuestions = state.questions.filter((item) => item.batchId === second.id);
    expect(secondQuestions).toHaveLength(40);
    expect(secondQuestions.map((item) => item.sourceTurnId)).toEqual(
      state.turns.slice(40).map((turn) => turn.id),
    );
    expect(secondQuestions.some((item) => firstIds.includes(item.sourceTurnId))).toBe(false);
  });

  it("corrige el examen, llena el repaso y actualiza el informe del tutor", async () => {
    const session = await ensureLearningSession({
      documentId: "doc-2",
      documentName: "Tema de muestra",
      materia: "Historia",
    });

    for (let index = 1; index <= 40; index += 1) {
      await recordLearningTurn({
        sessionId: session.id,
        question: `Pregunta ${index} sobre la Revolución Industrial`,
        answer: `${TURN_ANSWER} ${index}.`,
        sourceDocName: "Tema de muestra",
        sourceQuote: `${TURN_ANSWER} Cita ${index}.`,
        conceptTags: index <= 10 ? ["Causas"] : ["Consecuencias"],
      });
    }

    const state = getLearningSnapshot();
    const batch = state.batches.find((item) => item.status === "ready");
    expect(batch).toBeDefined();
    if (!batch) return;

    const attempt = await startLearningAttempt(batch.id);
    const questions = state.questions.filter((question) => question.batchId === batch.id);
    const answers: ExamAnswer[] = questions.map((question, index) => {
      const chosenIndex = index < 10 ? (question.correctIndex + 1) % 3 : question.correctIndex;
      return {
        questionId: question.id,
        chosenIndex: chosenIndex as 0 | 1 | 2,
        isCorrect: chosenIndex === question.correctIndex,
        timeMs: 4_000,
      };
    });

    const finished = await finishLearningAttempt(attempt.id, answers);
    expect(finished.attempt.score).toBe(30);
    expect(finished.attempt.total).toBe(40);

    const after = getLearningSnapshot();
    expect(after.reviews).toHaveLength(10);
    expect(after.mastery.length).toBeGreaterThan(0);
    expect(after.reports).toHaveLength(1);
    expect(finished.summary.averageScore).toBe(75);
    expect(finished.summary.totalExams).toBe(1);
    expect(dueReviewItems(after)).toHaveLength(10);
  });

  it("programa el repaso y sube el dominio al acertar", async () => {
    const session = await ensureLearningSession({
      documentId: "doc-3",
      documentName: "Material corto",
      materia: "Lengua",
    });

    for (let index = 1; index <= 40; index += 1) {
      await recordLearningTurn({
        sessionId: session.id,
        question: `Pregunta ${index} sobre el texto`,
        answer: `${TURN_ANSWER} ${index}.`,
        sourceDocName: "Material corto",
        sourceQuote: `${TURN_ANSWER} Cita ${index}.`,
        conceptTags: ["Argumentación"],
      });
    }

    const state = getLearningSnapshot();
    const batch = state.batches.find((item) => item.status === "ready");
    if (!batch) throw new Error("No se generó el examen.");
    const attempt = await startLearningAttempt(batch.id);
    const questions = state.questions.filter((question) => question.batchId === batch.id);
    const wrong = questions.map((question) => ({
      questionId: question.id,
      chosenIndex: ((question.correctIndex + 1) % 3) as 0 | 1 | 2,
      isCorrect: false,
      timeMs: 2_000,
    }));
    await finishLearningAttempt(attempt.id, wrong);

    const review = getLearningSnapshot().reviews[0];
    if (!review) throw new Error("No se creó el repaso.");
    const question = getLearningSnapshot().questions.find((item) => item.id === review.questionId);
    if (!question) throw new Error("No se encontró la pregunta.");

    const result = await answerReviewItem(review.id, question.correctIndex);
    expect(result.correct).toBe(true);
    expect(result.review.box).toBe(2);
    expect(result.review.lastResult).toBe("correct");
    expect(result.review.nextReviewAt).not.toBe(review.nextReviewAt);
  });

  it("el generador rechaza lotes incompletos sin perder los turnos", () => {
    expect(() => buildExamQuestions([], "batch-vacio")).toThrow(/40/);
  });

  it("el informe del tutor es comprensible sin datos", () => {
    const summary = buildTutorSummary(getLearningSnapshot());
    expect(summary.totalExams).toBe(0);
    expect(summary.averageScore).toBe(0);
    expect(summary.trendLabel).toBe("Sin datos");
    expect(summary.narrative).toContain("Todavía no hay exámenes");
  });
});
