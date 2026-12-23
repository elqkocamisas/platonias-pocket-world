import { describe, expect, it } from "vitest";

import {
  SOURCE_STATUS_META,
  canRetryAnalysis,
  isAnalysisInProgress,
  isPendingAudit,
  isSourcePublished,
} from "@/lib/platform/status";
import type { SourceStatus } from "@/lib/platform/types";

const STATUSES: SourceStatus[] = [
  "uploading",
  "queued",
  "analyzing",
  "pending_audit",
  "approved",
  "rejected",
  "failed",
  "archived",
];

describe("platform source status", () => {
  it("describe todos los estados con etiqueta y ayuda", () => {
    for (const status of STATUSES) {
      expect(SOURCE_STATUS_META[status].label.length).toBeGreaterThan(0);
      expect(SOURCE_STATUS_META[status].description.length).toBeGreaterThan(0);
    }
  });

  it("solo publica fuentes aprobadas", () => {
    expect(STATUSES.filter(isSourcePublished)).toEqual(["approved"]);
  });

  it("permite reintentar solo fuentes fallidas o rechazadas", () => {
    expect(STATUSES.filter(canRetryAnalysis)).toEqual(["rejected", "failed"]);
  });

  it("mantiene en curso la subida, la cola y el análisis", () => {
    expect(STATUSES.filter(isAnalysisInProgress)).toEqual(["uploading", "queued", "analyzing"]);
  });

  it("reserva la cola de auditoría a pending_audit", () => {
    expect(STATUSES.filter(isPendingAudit)).toEqual(["pending_audit"]);
  });
});
