import { buildReprompt } from "@/lib/academy/reprompt";
import type { AnswerEvaluation, Explanation, Reprompt, StudyQuestion } from "@/lib/academy/types";
import type { LlmProvider } from "@/lib/llm/provider";
import { validateTaskData } from "@/lib/llm/schemas";
import { CONSENT_VERSION, type LlmGatewayRequest } from "@/lib/llm/types";
import type { RagCitation } from "@/lib/rag";
import { normalizeText } from "@/lib/rag";

import { isVerifiedCitation } from "./citations";
import type { SemanticEvaluation, SemanticQuestion } from "./types";

function requestFor(
  task: LlmGatewayRequest["task"],
  documentId: string,
  source: string,
  focus: string,
  answer: string,
): LlmGatewayRequest {
  return {
    task,
    documentId,
    consentVersion: CONSENT_VERSION,
    source,
    focus,
    answer,
  };
}

function citationFor(question: SemanticQuestion, quote: string): RagCitation {
  return {
    docId: question.docId,
    docName: question.citation.docName,
    quote,
    score: 1,
  };
}

export async function evaluateSemanticAnswer(
  question: SemanticQuestion,
  answer: string,
  provider: LlmProvider,
  source = question.citation.quote,
  fallback?: () => AnswerEvaluation,
): Promise<SemanticEvaluation> {
  if (!answer.trim()) {
    return {
      verdict: "incorrect",
      score: 0,
      reasoning:
        "No hay respuesta que evaluar. Escribe una frase con tu interpretación del pasaje.",
      citation: null,
      engine: "local",
    };
  }

  const response = await provider.complete(
    requestFor("answer-evaluation", question.docId, source, question.conceptLabel, answer),
  );
  if (!response.ok) {
    return {
      verdict: "incorrect",
      score: 0,
      reasoning: "El evaluador semántico no está disponible.",
      citation: null,
      engine: "local",
    };
  }
  const checked = validateTaskData("answer-evaluation", response.data);
  if (!checked.ok) {
    return {
      verdict: "incorrect",
      score: 0,
      reasoning: "La evaluación semántica no es válida.",
      citation: null,
      engine: "local",
    };
  }
  const data = checked.data as Record<string, unknown>;
  const verdict = data["verdict"];
  if (verdict !== "correct" && verdict !== "partial" && verdict !== "incorrect") {
    return {
      verdict: "incorrect",
      score: 0,
      reasoning: "La evaluación semántica no es válida.",
      citation: null,
      engine: "local",
    };
  }
  const quote = normalizeText(typeof data["citation"] === "string" ? data["citation"] : "");
  if (!isVerifiedCitation(quote, source)) {
    const local = fallback?.();
    return {
      verdict: local?.verdict ?? "incorrect",
      score: local?.score ?? 0,
      reasoning: local?.reasoning ?? "La cita de la evaluación no se pudo verificar.",
      citation: local?.citation ?? null,
      engine: "local",
    };
  }

  return {
    verdict,
    score: typeof data["score"] === "number" ? data["score"] : 0,
    reasoning: typeof data["reason"] === "string" ? data["reason"] : "Sin razonamiento.",
    citation: citationFor(question, quote),
    engine: "semantic",
  };
}

export function semanticToAnswerEvaluation(evaluation: SemanticEvaluation): AnswerEvaluation {
  return {
    verdict: evaluation.verdict,
    score: evaluation.score,
    reasoning: evaluation.reasoning,
    matchedTerms: [],
    missingTerms: [],
    coverage: 0,
    overlap: 0,
    ...(evaluation.citation ? { citation: evaluation.citation } : {}),
    engine: evaluation.engine,
  };
}

export function semanticReprompt(question: StudyQuestion, evaluation: AnswerEvaluation): Reprompt {
  return buildReprompt(question, evaluation);
}

export function buildSemanticReprompt(evaluation: AnswerEvaluation): Reprompt {
  const detail = evaluation.reasoning.replace(/\s+/g, " ").trim().slice(0, 240);
  return {
    text: detail
      ? `El evaluador señala: ${detail} ¿Qué parte de tu respuesta necesita apoyarse mejor en el pasaje?`
      : "Tu respuesta no cubre todavía la relación central del pasaje. Vuelve a la cita y explica qué consecuencia se sigue.",
    focusTerms: evaluation.missingTerms.slice(0, 2),
  };
}

export async function buildSemanticExplanation(
  question: SemanticQuestion,
  provider: LlmProvider,
  source = question.citation.quote,
): Promise<Explanation> {
  const response = await provider.complete(
    requestFor("explanation", question.docId, source, question.conceptLabel, question.answer),
  );
  if (response.ok) {
    const checked = validateTaskData("explanation", response.data);
    if (checked.ok) {
      const data = checked.data as Record<string, unknown>;
      const citations = Array.isArray(data["citations"]) ? data["citations"] : [];
      const quote = citations.find(
        (item): item is string => typeof item === "string" && isVerifiedCitation(item, source),
      );
      if (typeof data["explanation"] === "string" && quote) {
        return { text: data["explanation"], citation: citationFor(question, quote) };
      }
    }
  }
  return {
    text: `La cita de «${question.citation.docName}» dice: “${question.citation.quote}” La idea central es ${question.conceptLabel}. Vuelve al pasaje y explica qué relación o consecuencia se sigue de él con tus palabras.`,
    citation: question.citation,
  };
}
