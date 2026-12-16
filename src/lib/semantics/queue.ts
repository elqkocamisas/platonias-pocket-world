import type { LlmErrorCode } from "@/lib/llm/types";

import {
  FIRST_SECTION_CONCEPTS,
  type DocumentSection,
  type SemanticEstimate,
  type SemanticJob,
  type SemanticProgress,
} from "./types";

export type SemanticJobResult =
  { ok: true } | { ok: false; code: LlmErrorCode; retryAfterMs?: number };

export type SemanticJobExecutor = (
  job: SemanticJob,
  signal: AbortSignal,
) => Promise<SemanticJobResult>;

export type SemanticQueueOptions = {
  jobs: readonly SemanticJob[];
  execute: SemanticJobExecutor;
  saveJob: (job: SemanticJob) => Promise<void>;
  signal?: AbortSignal;
  now?: () => Date;
  dailyCap?: number;
  dailyUsed?: number;
  onDailyUsed?: (used: number) => Promise<void>;
  onProgress?: (progress: SemanticProgress) => void;
};

export type SemanticQueueResult = {
  jobs: SemanticJob[];
  calls: number;
  dailyUsed: number;
  stoppedReason: "done" | "cancelled" | "quota" | "paused" | "cap";
};

const PAUSE_CODES = new Set<LlmErrorCode>([
  "sin-sesion",
  "sesion-caducada",
  "sin-consentimiento",
  "proveedor-ausente",
  "servicio-no-configurado",
  "cuota-diaria",
]);

const FAILED_CODES = new Set<LlmErrorCode>(["respuesta-invalida", "solicitud-invalida"]);

function nowIso(now: Date): string {
  return now.toISOString();
}

export function planSemanticJobs(
  docId: string,
  sections: readonly DocumentSection[],
  now = new Date(),
): SemanticJob[] {
  const jobs: SemanticJob[] = [];
  for (const section of sections) {
    jobs.push({
      id: `job:${docId}:${section.id}:concepts`,
      docId,
      sectionId: section.id,
      sectionIndex: section.index,
      kind: "concepts",
      status: "queued",
      attempts: 0,
      nextRunAt: nowIso(now),
      lastErrorCode: null,
      createdAt: nowIso(now),
      updatedAt: nowIso(now),
    });
  }
  const first = sections[0];
  if (first) {
    jobs.push({
      id: `job:${docId}:${first.id}:questions`,
      docId,
      sectionId: first.id,
      sectionIndex: first.index,
      kind: "questions",
      status: "queued",
      attempts: 0,
      nextRunAt: nowIso(now),
      lastErrorCode: null,
      createdAt: nowIso(now),
      updatedAt: nowIso(now),
    });
  }
  return jobs;
}

export function planQuestionJob(
  docId: string,
  section: DocumentSection,
  now = new Date(),
): SemanticJob {
  return {
    id: `job:${docId}:${section.id}:questions:on-demand`,
    docId,
    sectionId: section.id,
    sectionIndex: section.index,
    kind: "questions",
    status: "queued",
    attempts: 0,
    nextRunAt: nowIso(now),
    lastErrorCode: null,
    createdAt: nowIso(now),
    updatedAt: nowIso(now),
  };
}

export function estimateSemanticRun(
  sections: readonly DocumentSection[],
  concepts = FIRST_SECTION_CONCEPTS,
): SemanticEstimate {
  const conceptCalls = sections.length;
  const questionCalls = sections.length > 0 ? Math.min(concepts, FIRST_SECTION_CONCEPTS) : 0;
  const totalCalls = conceptCalls + questionCalls;
  return {
    sections: sections.length,
    conceptCalls,
    questionCalls,
    totalCalls,
    estimatedSeconds: totalCalls * 12,
  };
}

export function semanticProgress(
  jobs: readonly SemanticJob[],
  current?: SemanticJob | null,
): SemanticProgress {
  const total = jobs.length;
  const done = jobs.filter((job) => job.status === "done").length;
  const failed = jobs.filter((job) => job.status === "failed").length;
  const paused = jobs.filter((job) => job.status === "paused").length;
  return {
    total,
    done,
    failed,
    paused,
    currentSection: current?.sectionIndex ?? null,
    currentKind: current?.kind ?? null,
  };
}

function nextJob(jobs: readonly SemanticJob[], now: Date): SemanticJob | undefined {
  return jobs
    .filter((job) => job.status === "queued" && new Date(job.nextRunAt).getTime() <= now.getTime())
    .sort(
      (left, right) =>
        left.sectionIndex - right.sectionIndex || left.kind.localeCompare(right.kind),
    )[0];
}

function update(job: SemanticJob, patch: Partial<SemanticJob>, now: Date): SemanticJob {
  return { ...job, ...patch, updatedAt: nowIso(now) };
}

async function pauseQueued(
  jobs: SemanticJob[],
  saveJob: (job: SemanticJob) => Promise<void>,
  now: Date,
): Promise<SemanticJob[]> {
  const next = [...jobs];
  for (let index = 0; index < next.length; index += 1) {
    const job = next[index];
    if (!job || job.status !== "queued") continue;
    const paused = update(job, { status: "paused" }, now);
    next[index] = paused;
    await saveJob(paused);
  }
  return next;
}

export async function runSemanticQueue(
  options: SemanticQueueOptions,
): Promise<SemanticQueueResult> {
  const now = options.now ?? (() => new Date());
  const dailyCap = options.dailyCap ?? 30;
  const dailyUsedAtStart = options.dailyUsed ?? 0;
  let jobs = [...options.jobs];
  let calls = 0;
  let stoppedReason: SemanticQueueResult["stoppedReason"] = "done";

  while (true) {
    if (options.signal?.aborted) {
      stoppedReason = "cancelled";
      break;
    }
    if (dailyUsedAtStart + calls >= dailyCap) {
      jobs = await pauseQueued(jobs, options.saveJob, now());
      stoppedReason = "cap";
      break;
    }

    const job = nextJob(jobs, now());
    if (!job) break;

    const running = update(job, { status: "running", attempts: job.attempts + 1 }, now());
    jobs = jobs.map((item) => (item.id === running.id ? running : item));
    await options.saveJob(running);
    options.onProgress?.(semanticProgress(jobs, running));

    let result: SemanticJobResult;
    try {
      result = await options.execute(running, options.signal ?? new AbortController().signal);
    } catch {
      result = { ok: false, code: "sin-conexion" };
    }
    calls += 1;
    await options.onDailyUsed?.(dailyUsedAtStart + calls);

    if (result.ok) {
      const done = update(running, { status: "done", lastErrorCode: null }, now());
      jobs = jobs.map((item) => (item.id === done.id ? done : item));
      await options.saveJob(done);
      options.onProgress?.(semanticProgress(jobs));
      continue;
    }

    if (PAUSE_CODES.has(result.code)) {
      const paused = update(running, { status: "paused", lastErrorCode: result.code }, now());
      jobs = jobs.map((item) => (item.id === paused.id ? paused : item));
      await options.saveJob(paused);
      jobs = await pauseQueued(jobs, options.saveJob, now());
      stoppedReason = result.code === "cuota-diaria" ? "quota" : "paused";
      break;
    }

    if (FAILED_CODES.has(result.code)) {
      const failed = update(running, { status: "failed", lastErrorCode: result.code }, now());
      jobs = jobs.map((item) => (item.id === failed.id ? failed : item));
      await options.saveJob(failed);
      options.onProgress?.(semanticProgress(jobs));
      continue;
    }

    const delay = result.retryAfterMs ?? Math.min(60_000, 2 ** running.attempts * 1_000);
    const retryAt = new Date(now().getTime() + delay);
    const retried = update(
      running,
      { status: "queued", nextRunAt: retryAt.toISOString(), lastErrorCode: result.code },
      now(),
    );
    jobs = jobs.map((item) => (item.id === retried.id ? retried : item));
    await options.saveJob(retried);
    options.onProgress?.(semanticProgress(jobs));
    stoppedReason = result.code === "cuota-proveedor" ? "quota" : "paused";
    break;
  }

  options.onProgress?.(semanticProgress(jobs));
  return { jobs, calls, dailyUsed: dailyUsedAtStart + calls, stoppedReason };
}
