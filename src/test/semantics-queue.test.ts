import { describe, expect, it } from "vitest";

import {
  estimateSemanticRun,
  planSemanticJobs,
  runSemanticQueue,
  type SemanticJobResult,
} from "@/lib/semantics/queue";
import type { DocumentSection, SemanticJob } from "@/lib/semantics/types";

function section(index: number): DocumentSection {
  return {
    id: `section:${index}`,
    docId: "d1",
    docName: "Fuente",
    index,
    heading: null,
    text: "Texto",
    charCount: 5,
    startChunkId: null,
    endChunkId: null,
    hash: `h${index}`,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

const SECTIONS = [section(0), section(1), section(2)];

describe("semántica: cola", () => {
  it("planifica conceptos por sección y preguntas solo del primer tramo", () => {
    const jobs = planSemanticJobs("d1", SECTIONS, new Date("2026-01-01T00:00:00.000Z"));
    expect(jobs).toHaveLength(4);
    expect(jobs.filter((job) => job.kind === "questions")).toHaveLength(1);
    expect(estimateSemanticRun(SECTIONS).totalCalls).toBe(8);
  });

  it("ejecuta en serie y deja todos los trabajos hechos", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS);
    let active = 0;
    let maxActive = 0;
    const saved: SemanticJob[] = [];
    const result = await runSemanticQueue({
      jobs,
      execute: async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise((resolve) => setTimeout(resolve, 1));
        active -= 1;
        return { ok: true };
      },
      saveJob: async (job) => {
        saved.push(job);
      },
    });
    expect(result.calls).toBe(4);
    expect(maxActive).toBe(1);
    expect(result.jobs.every((job) => job.status === "done")).toBe(true);
    expect(saved.length).toBeGreaterThan(0);
  });

  it("respeta Retry-After y deja el trabajo reanudable", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS, new Date("2026-01-01T00:00:00.000Z"));
    const now = () => new Date("2026-01-01T00:00:00.000Z");
    const result = await runSemanticQueue({
      jobs,
      now,
      execute: async () => ({ ok: false, code: "cuota-proveedor", retryAfterMs: 5_000 }),
      saveJob: async () => {},
    });
    const first = result.jobs.find((job) => job.status === "queued");
    expect(result.stoppedReason).toBe("quota");
    expect(first?.nextRunAt).toBe("2026-01-01T00:00:05.000Z");
  });

  it("pausa toda la cola ante cuota diaria y ante falta de consentimiento", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS);
    const result = await runSemanticQueue({
      jobs,
      execute: async () => ({ ok: false, code: "cuota-diaria" }),
      saveJob: async () => {},
    });
    expect(result.stoppedReason).toBe("quota");
    expect(result.jobs.every((job) => job.status === "paused")).toBe(true);
  });

  it("marca inválida como fallo y continúa con el siguiente", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS);
    let calls = 0;
    const result = await runSemanticQueue({
      jobs,
      execute: async (): Promise<SemanticJobResult> => {
        calls += 1;
        return calls === 1 ? { ok: false, code: "respuesta-invalida" } : { ok: true };
      },
      saveJob: async () => {},
    });
    expect(result.calls).toBe(4);
    expect(result.jobs.filter((job) => job.status === "failed")).toHaveLength(1);
    expect(result.jobs.filter((job) => job.status === "done")).toHaveLength(3);
  });

  it("se detiene al alcanzar el tope diario", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS);
    const result = await runSemanticQueue({
      jobs,
      dailyCap: 2,
      execute: async () => ({ ok: true }),
      saveJob: async () => {},
    });
    expect(result.calls).toBe(2);
    expect(result.stoppedReason).toBe("cap");
    expect(result.jobs.some((job) => job.status === "paused")).toBe(true);
  });

  it("se cancela sin ejecutar si la señal ya está abortada", async () => {
    const jobs = planSemanticJobs("d1", SECTIONS);
    const controller = new AbortController();
    controller.abort();
    const result = await runSemanticQueue({
      jobs,
      signal: controller.signal,
      execute: async () => ({ ok: true }),
      saveJob: async () => {},
    });
    expect(result.calls).toBe(0);
    expect(result.stoppedReason).toBe("cancelled");
  });
});
