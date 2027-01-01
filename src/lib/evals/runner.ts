import { LlmProviderError } from "@/lib/llm/errors";
import type { LlmProvider } from "@/lib/llm/provider";
import { validateTaskData } from "@/lib/llm/schemas";
import { CONSENT_VERSION, type LlmGatewayResponse } from "@/lib/llm/types";
import { locateCitation } from "@/lib/semantics/citations";

import { EVAL_CASES, EVAL_DOCUMENTS, EVAL_THRESHOLDS } from "./catalog";
import type { EvalCase, EvalDocument } from "./catalog";

export type EvalCaseResult = {
  caseId: string;
  docId: string;
  kind: EvalCase["kind"];
  expectedVerdict: EvalCase["expectedVerdict"];
  verdict: "correct" | "partial" | "incorrect";
  citationValid: boolean;
  inventedCitation: boolean;
  providerError: string | null;
  passed: boolean;
};

export type EvalRun = {
  status: "borrador-pendiente-validacion-humana";
  generatedAt: string;
  provider: string;
  documents: Array<{
    id: string;
    pages: number;
    concepts: number;
    status: EvalDocument["status"];
  }>;
  total: number;
  calls: number;
  concordance: number;
  inventedCitations: number;
  missingCitations: number;
  correctParaphrasesAccepted: number;
  thresholds: typeof EVAL_THRESHOLDS;
  passed: boolean;
  cases: EvalCaseResult[];
};

type RunOptions = {
  provider: LlmProvider;
  documents?: readonly EvalDocument[];
  cases?: readonly EvalCase[];
  providerLabel?: string;
  now?: () => Date;
};

function sourceFor(document: EvalDocument): string {
  return document.text.slice(0, 12_000);
}

function validVerdict(value: unknown): value is EvalCaseResult["verdict"] {
  return value === "correct" || value === "partial" || value === "incorrect";
}

function resultFor(
  item: EvalCase,
  verdict: EvalCaseResult["verdict"],
  options: {
    citationValid?: boolean;
    inventedCitation?: boolean;
    providerError?: string | null;
  } = {},
): EvalCaseResult {
  const citationValid = options.citationValid ?? false;
  const inventedCitation = options.inventedCitation ?? false;
  const providerError = options.providerError ?? null;
  const verdictMatches = verdict === item.expectedVerdict;
  const citationSatisfied = citationValid || item.kind !== "paraphrase-correct";
  const passed = providerError === null && verdictMatches && citationSatisfied && !inventedCitation;
  return {
    caseId: item.id,
    docId: item.docId,
    kind: item.kind,
    expectedVerdict: item.expectedVerdict,
    verdict,
    citationValid,
    inventedCitation,
    providerError,
    passed,
  };
}

async function evaluateCase(
  item: EvalCase,
  document: EvalDocument,
  provider: LlmProvider,
): Promise<EvalCaseResult> {
  if (item.kind === "empty" || item.answer.trim().length === 0) {
    return resultFor(item, "incorrect");
  }

  const source = sourceFor(document);
  const focus = document.concepts.find((concept) => concept.id === item.conceptId)?.label;
  let response: LlmGatewayResponse;
  try {
    response = await provider.complete({
      task: "answer-evaluation",
      documentId: document.id,
      consentVersion: CONSENT_VERSION,
      source,
      ...(focus ? { focus } : {}),
      answer: item.answer,
    });
  } catch (error) {
    return resultFor(item, "incorrect", {
      providerError: error instanceof LlmProviderError ? error.code : "sin-conexion",
    });
  }

  if (!response.ok) {
    return resultFor(item, "incorrect", { providerError: response.error.code });
  }
  const checked = validateTaskData("answer-evaluation", response.data);
  if (!checked.ok) {
    return resultFor(item, "incorrect", { providerError: "respuesta-invalida" });
  }
  const data = checked.data as Record<string, unknown>;
  if (!validVerdict(data["verdict"])) {
    return resultFor(item, "incorrect", { providerError: "respuesta-invalida" });
  }

  const quote = typeof data["citation"] === "string" ? data["citation"] : "";
  const located = quote ? locateCitation(quote, source) : null;
  return resultFor(item, data["verdict"], {
    citationValid: located !== null,
    inventedCitation: Boolean(quote) && located === null,
  });
}

export async function runEvals(options: RunOptions): Promise<EvalRun> {
  const documents = options.documents ?? EVAL_DOCUMENTS;
  const cases = options.cases ?? EVAL_CASES;
  const now = options.now ?? (() => new Date());
  const results: EvalCaseResult[] = [];
  let calls = 0;

  for (const item of cases) {
    const document = documents.find((candidate) => candidate.id === item.docId);
    if (!document) {
      results.push(resultFor(item, "incorrect", { providerError: "documento-ausente" }));
      continue;
    }
    const result = await evaluateCase(item, document, options.provider);
    if (item.kind !== "empty" && item.answer.trim().length > 0) calls += 1;
    results.push(result);
  }

  const total = results.length;
  const concordant = results.filter(
    (item) => item.providerError === null && item.verdict === item.expectedVerdict,
  ).length;
  const inventedCitations = results.filter((item) => item.inventedCitation).length;
  const missingCitations = results.filter(
    (item) => item.providerError === null && !item.citationValid && item.kind !== "empty",
  ).length;
  const correctCases = results.filter((item) => item.kind === "paraphrase-correct");
  const correctAccepted = correctCases.filter(
    (item) => item.providerError === null && item.verdict === "correct" && item.citationValid,
  ).length;
  const concordance = total === 0 ? 1 : concordant / total;
  const correctParaphrasesAccepted =
    correctCases.length === 0 ? 1 : correctAccepted / correctCases.length;
  const passed =
    concordance >= EVAL_THRESHOLDS.concordance &&
    inventedCitations <= EVAL_THRESHOLDS.inventedCitations &&
    correctParaphrasesAccepted >= EVAL_THRESHOLDS.correctParaphrasesAccepted;

  return {
    status: "borrador-pendiente-validacion-humana",
    generatedAt: now().toISOString(),
    provider: options.providerLabel ?? "proveedor-falso",
    documents: documents.map((document) => ({
      id: document.id,
      pages: document.pages,
      concepts: document.concepts.length,
      status: document.status,
    })),
    total,
    calls,
    concordance,
    inventedCitations,
    missingCitations,
    correctParaphrasesAccepted,
    thresholds: EVAL_THRESHOLDS,
    passed,
    cases: results,
  };
}
