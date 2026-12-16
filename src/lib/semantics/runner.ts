import {
  CONSENT_VERSION,
  type JsonValue,
  type LlmGatewayRequest,
  type LlmGatewayResponse,
} from "@/lib/llm/types";
import { validateTaskData } from "@/lib/llm/schemas";
import type { LlmProvider } from "@/lib/llm/provider";
import type { RagCitation, RagDocument } from "@/lib/rag";
import { normalizeText } from "@/lib/rag";

import { citationChunk, locateCitation } from "./citations";
import { mergeConcepts, normalizeConceptLabel } from "./merge";
import { filterDuplicateQuestions, isAcceptableQuestion } from "./quality";
import {
  planQuestionJob,
  planSemanticJobs,
  runSemanticQueue,
  type SemanticJobResult,
} from "./queue";
import {
  getMeta,
  listConcepts,
  listJobs,
  listQuestions,
  saveConcepts,
  saveJob,
  saveJobs,
  saveQuestions,
  saveSections,
  setMeta,
} from "./store";
import {
  FIRST_SECTION_CONCEPTS,
  type DocumentSection,
  type SemanticConcept,
  type SemanticJob,
  type SemanticProgress,
  type SemanticQuestion,
} from "./types";

type RunnerOptions = {
  document: RagDocument;
  sections: readonly DocumentSection[];
  provider: LlmProvider;
  concepts: readonly SemanticConcept[];
  onConcepts: (concepts: readonly SemanticConcept[]) => Promise<void>;
  onQuestions: (questions: readonly SemanticQuestion[]) => Promise<void>;
  now?: () => Date;
};

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as RawRecord)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function asImportance(value: unknown): 1 | 2 | 3 {
  return value === 3 ? 3 : value === 2 ? 2 : 1;
}

function slug(value: string): string {
  return normalizeConceptLabel(value).replace(/\s+/g, "-").slice(0, 48) || "concepto";
}

function requestFor(
  task: LlmGatewayRequest["task"],
  documentId: string,
  source: string,
  focus?: string,
  answer?: string,
): LlmGatewayRequest {
  return {
    task,
    documentId,
    consentVersion: CONSENT_VERSION,
    source,
    ...(focus ? { focus } : {}),
    ...(answer ? { answer } : {}),
  };
}

function dailyMetaKey(now: Date): string {
  return `daily-calls:${now.toISOString().slice(0, 10)}`;
}

async function dailyUsage(now: Date): Promise<{ key: string; used: number }> {
  const key = dailyMetaKey(now);
  const raw = await getMeta(key);
  const parsed = raw === null ? 0 : Number.parseInt(raw, 10);
  return { key, used: Number.isFinite(parsed) && parsed > 0 ? parsed : 0 };
}

function failureOf(response: LlmGatewayResponse): SemanticJobResult {
  if (response.ok) return { ok: true };
  return {
    ok: false,
    code: response.error.code,
    ...(response.error.retryAfterMs === undefined
      ? {}
      : { retryAfterMs: response.error.retryAfterMs }),
  };
}

export function createSemanticJobRunner(options: RunnerOptions) {
  let concepts = [...options.concepts];
  const now = options.now ?? (() => new Date());

  return async (job: SemanticJob, signal: AbortSignal): Promise<SemanticJobResult> => {
    if (signal.aborted) return { ok: false, code: "sin-conexion" };
    const section = options.sections.find((item) => item.id === job.sectionId);
    if (!section) return { ok: false, code: "solicitud-invalida" };

    if (job.kind === "concepts") {
      const response = await options.provider.complete(
        requestFor("concept-extraction", options.document.id, section.text),
      );
      if (!response.ok) return failureOf(response);
      const checked = validateTaskData("concept-extraction", response.data);
      if (!checked.ok) return { ok: false, code: "respuesta-invalida" };
      const raw = asRecord(checked.data);
      const rawConcepts = raw && Array.isArray(raw["concepts"]) ? raw["concepts"] : [];
      const createdAt = now().toISOString();
      const extracted: SemanticConcept[] = [];

      for (const value of rawConcepts) {
        const item = asRecord(value);
        if (!item) continue;
        const label = normalizeText(asString(item["label"]));
        const definition = normalizeText(asString(item["definition"]));
        const citation = asString(item["citation"]).trim();
        const located = locateCitation(citation, section.text);
        if (!label || !definition || !located) continue;
        const chunk = citationChunk(located, options.document.chunks);
        const normalizedKey = normalizeConceptLabel(label);
        extracted.push({
          id: `semantic-concept:${options.document.id}:${section.id}:${slug(label)}`,
          docId: options.document.id,
          sectionId: section.id,
          sectionIndex: section.index,
          label,
          normalizedKey,
          definition,
          keywords: [...new Set(asStringArray(item["keywords"]))].slice(0, 8),
          importance: asImportance(item["importance"]),
          relations: asStringArray(item["relations"]).slice(0, 8),
          citation: located,
          chunkIds: chunk ? [chunk.id] : [],
          source: "semantic",
          createdAt,
        });
      }

      if (extracted.length === 0) return { ok: false, code: "respuesta-invalida" };
      concepts = mergeConcepts([...concepts, ...extracted]);
      await options.onConcepts(concepts);
      return { ok: true };
    }

    const sectionConcepts = concepts
      .filter((concept) => concept.sectionId === section.id)
      .sort((left, right) => right.importance - left.importance)
      .slice(0, FIRST_SECTION_CONCEPTS);
    if (sectionConcepts.length === 0) return { ok: false, code: "respuesta-invalida" };

    const createdAt = now().toISOString();
    const generated: SemanticQuestion[] = [];

    for (const concept of sectionConcepts) {
      const response = await options.provider.complete(
        requestFor("question-generation", options.document.id, section.text, concept.label),
      );
      if (!response.ok) return failureOf(response);
      const checked = validateTaskData("question-generation", response.data);
      if (!checked.ok) continue;
      const raw = asRecord(checked.data);
      const rawQuestions = raw && Array.isArray(raw["questions"]) ? raw["questions"] : [];

      for (const value of rawQuestions) {
        const item = asRecord(value);
        if (!item) continue;
        const prompt = normalizeText(asString(item["prompt"]));
        const answer = normalizeText(asString(item["answer"]));
        const quote = asString(item["citation"]).trim();
        if (!prompt || !answer || !isAcceptableQuestion(prompt, answer, quote, section.text))
          continue;
        const located = locateCitation(quote, section.text);
        if (!located) continue;
        const chunk = citationChunk(located, options.document.chunks);
        const citation: RagCitation = {
          docId: options.document.id,
          docName: options.document.name,
          quote,
          score: 1,
        };
        generated.push({
          id: `semantic-question:${options.document.id}:${section.id}:${concept.id}:${generated.length}`,
          docId: options.document.id,
          sectionId: section.id,
          sectionIndex: section.index,
          conceptId: concept.id,
          conceptLabel: concept.label,
          prompt,
          answer,
          citation: { ...citation, quote: located },
          sourceChunkId: chunk?.id ?? section.startChunkId ?? "",
          engine: "semantic",
          createdAt,
        });
        break;
      }
    }

    const unique = filterDuplicateQuestions(generated);
    if (unique.length === 0) return { ok: false, code: "respuesta-invalida" };
    await options.onQuestions(unique);
    return { ok: true };
  };
}

export type RunSemanticQuestionsOptions = {
  provider: LlmProvider;
  signal?: AbortSignal;
  dailyCap?: number;
  now?: () => Date;
};

export async function runSemanticQuestionsForSection(
  document: RagDocument,
  sections: DocumentSection[],
  section: DocumentSection,
  options: RunSemanticQuestionsOptions,
): Promise<{
  jobs: SemanticJob[];
  questions: SemanticQuestion[];
  calls: number;
  stoppedReason: string;
}> {
  const existingJobs = await listJobs(document.id);
  const planned = planQuestionJob(document.id, section, options.now?.() ?? new Date());
  const existing = existingJobs.find((job) => job.id === planned.id);
  const job =
    existing && existing.status === "done"
      ? existing
      : {
          ...planned,
          ...(existing ?? {}),
          status: "queued" as const,
          nextRunAt: planned.nextRunAt,
          lastErrorCode: null,
        };
  await saveJob(job);

  const concepts = await listConcepts(document.id);
  const usage = await dailyUsage(options.now?.() ?? new Date());
  const execute = createSemanticJobRunner({
    document,
    sections,
    provider: options.provider,
    concepts,
    onConcepts: (next) => saveConcepts(next),
    onQuestions: (questions) => saveQuestions(questions),
    ...(options.now ? { now: options.now } : {}),
  });
  const queue = await runSemanticQueue({
    jobs: [job],
    execute,
    saveJob,
    dailyUsed: usage.used,
    onDailyUsed: (used) => setMeta(usage.key, String(used)),
    ...(options.dailyCap === undefined ? {} : { dailyCap: options.dailyCap }),
    ...(options.signal ? { signal: options.signal } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  return {
    jobs: queue.jobs,
    questions: await listQuestions(document.id),
    calls: queue.calls,
    stoppedReason: queue.stoppedReason,
  };
}

export type RunSemanticDocumentOptions = {
  provider: LlmProvider;
  signal?: AbortSignal;
  dailyCap?: number;
  onProgress?: (progress: SemanticProgress) => void;
  now?: () => Date;
};

export type RunSemanticDocumentResult = {
  sections: DocumentSection[];
  jobs: SemanticJob[];
  concepts: SemanticConcept[];
  questions: SemanticQuestion[];
  calls: number;
  stoppedReason: string;
};

export async function runSemanticDocument(
  document: RagDocument,
  sections: DocumentSection[],
  options: RunSemanticDocumentOptions,
): Promise<RunSemanticDocumentResult> {
  await saveSections(sections);
  const usage = await dailyUsage(options.now?.() ?? new Date());
  const existingJobs = await listJobs(document.id);
  const planned = planSemanticJobs(document.id, sections, options.now?.() ?? new Date());
  const jobs = planned.map((job) => {
    const existing = existingJobs.find((current) => current.id === job.id);
    if (!existing) return job;
    if (existing.status !== "done") {
      return {
        ...existing,
        status: "queued" as const,
        nextRunAt: job.nextRunAt,
        lastErrorCode: null,
      };
    }
    return existing;
  });
  await saveJobs(jobs);

  const existingConcepts = await listConcepts(document.id);
  const execute = createSemanticJobRunner({
    document,
    sections,
    provider: options.provider,
    concepts: existingConcepts,
    onConcepts: (concepts) => saveConcepts(concepts),
    onQuestions: (questions) => saveQuestions(questions),
    ...(options.now ? { now: options.now } : {}),
  });

  const queue = await runSemanticQueue({
    jobs,
    execute,
    saveJob,
    dailyUsed: usage.used,
    onDailyUsed: (used) => setMeta(usage.key, String(used)),
    ...(options.signal ? { signal: options.signal } : {}),
    ...(options.dailyCap === undefined ? {} : { dailyCap: options.dailyCap }),
    ...(options.onProgress ? { onProgress: options.onProgress } : {}),
    ...(options.now ? { now: options.now } : {}),
  });

  const [concepts, questions] = await Promise.all([
    listConcepts(document.id),
    listQuestions(document.id),
  ]);
  return {
    sections,
    jobs: queue.jobs,
    concepts,
    questions,
    calls: queue.calls,
    stoppedReason: queue.stoppedReason,
  };
}
