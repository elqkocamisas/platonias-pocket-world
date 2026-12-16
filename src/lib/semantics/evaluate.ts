import { buildReprompt } from "@/lib/academy/reprompt";
import type { AnswerEvaluation, Explanation, Reprompt, StudyQuestion } from "@/lib/academy/types";
import type { LlmProvider } from "@/lib/llm/provider";
import { validateTaskData } from "@/lib/llm/schemas";
import { CONSENT_VERSION, type LlmGatewayRequest } from "@/lib/llm/types";
import type { RagCitation } from "@/lib/rag";
import { normalizeText } from "@/lib/rag";

import { locateCitation } from "./citations";
import { questionLeaksAnswer } from "./quality";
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

function localEvaluation(
  fallback: (() => AnswerEvaluation) | undefined,
  reason: string,
): SemanticEvaluation {
  const local = fallback?.();
  return {
    verdict: local?.verdict ?? "incorrect",
    score: local?.score ?? 0,
    reasoning: local?.reasoning ?? reason,
    citation: local?.citation ?? null,
    engine: "local",
    ...(local
      ? {
          matchedTerms: local.matchedTerms,
          missingTerms: local.missingTerms,
          coverage: local.coverage,
          overlap: local.overlap,
        }
      : {}),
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
    return localEvaluation(fallback, "El evaluador semántico no está disponible.");
  }
  const checked = validateTaskData("answer-evaluation", response.data);
  if (!checked.ok) {
    return localEvaluation(fallback, "La evaluación semántica no es válida.");
  }
  const data = checked.data as Record<string, unknown>;
  const verdict = data["verdict"];
  if (verdict !== "correct" && verdict !== "partial" && verdict !== "incorrect") {
    return localEvaluation(fallback, "La evaluación semántica no es válida.");
  }
  const quote = normalizeText(typeof data["citation"] === "string" ? data["citation"] : "");
  const located = locateCitation(quote, source);
  if (!located) {
    return localEvaluation(fallback, "La cita de la evaluación no se pudo verificar.");
  }

  return {
    verdict,
    score: typeof data["score"] === "number" ? data["score"] : 0,
    reasoning: typeof data["reason"] === "string" ? data["reason"] : "Sin razonamiento.",
    citation: citationFor(question, located),
    engine: "semantic",
  };
}

export function semanticToAnswerEvaluation(evaluation: SemanticEvaluation): AnswerEvaluation {
  return {
    verdict: evaluation.verdict,
    score: evaluation.score,
    reasoning: evaluation.reasoning,
    matchedTerms: evaluation.matchedTerms ?? [],
    missingTerms: evaluation.missingTerms ?? [],
    coverage: evaluation.coverage ?? 0,
    overlap: evaluation.overlap ?? 0,
    ...(evaluation.citation ? { citation: evaluation.citation } : {}),
    engine: evaluation.engine,
  };
}

export function semanticReprompt(question: StudyQuestion, evaluation: AnswerEvaluation): Reprompt {
  return buildReprompt(question, evaluation);
}

export function buildSemanticReprompt(
  question: StudyQuestion,
  evaluation: AnswerEvaluation,
  answer = "",
): Reprompt {
  const detail = evaluation.reasoning.replace(/\s+/g, " ").trim().slice(0, 240);
  if (!detail || (answer && questionLeaksAnswer(detail, answer))) {
    return buildReprompt(question, evaluation);
  }
  return {
    text: `El evaluador señala: ${detail} ¿Qué parte de tu respuesta necesita apoyarse mejor en el pasaje?`,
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
      const quote = citations
        .filter((item): item is string => typeof item === "string")
        .map((item) => locateCitation(item, source))
        .find((item): item is string => item !== null);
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
