import type { SourceStatus } from "./types";

export const SOURCE_STATUS_META: Record<
  SourceStatus,
  {
    label: string;
    description: string;
    tone: "neutral" | "progress" | "warning" | "success" | "danger";
  }
> = {
  uploading: {
    label: "Subiendo",
    description: "La fuente se está guardando en el centro.",
    tone: "progress",
  },
  queued: {
    label: "En cola",
    description: "La fuente espera el turno de análisis IA.",
    tone: "neutral",
  },
  analyzing: {
    label: "En análisis",
    description: "La IA está extrayendo conceptos, preguntas y citas.",
    tone: "progress",
  },
  pending_audit: {
    label: "Pendiente de auditoría",
    description: "El análisis ha terminado y espera al tutor superior.",
    tone: "warning",
  },
  approved: {
    label: "Aprobada",
    description: "La fuente y su análisis han sido aprobados.",
    tone: "success",
  },
  rejected: {
    label: "Rechazada",
    description: "El tutor superior ha rechazado la fuente o su análisis.",
    tone: "danger",
  },
  failed: {
    label: "Con error",
    description: "El análisis no pudo completarse. Se puede reintentar.",
    tone: "danger",
  },
  archived: {
    label: "Archivada",
    description: "La fuente ya no se usa en el estudio.",
    tone: "neutral",
  },
};

export function isSourcePublished(status: SourceStatus): boolean {
  return status === "approved";
}

export function canRetryAnalysis(status: SourceStatus): boolean {
  return status === "failed" || status === "rejected";
}

export function isAnalysisInProgress(status: SourceStatus): boolean {
  return status === "uploading" || status === "queued" || status === "analyzing";
}

export function isPendingAudit(status: SourceStatus): boolean {
  return status === "pending_audit";
}

export const STATUS_TONE_CLASS: Record<(typeof SOURCE_STATUS_META)[SourceStatus]["tone"], string> =
  {
    neutral: "border-line bg-background text-muted-foreground",
    progress: "border-primary/30 bg-primary/5 text-primary",
    warning: "border-gold/40 bg-gold/10 text-gold",
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
    danger: "border-destructive/40 bg-destructive/10 text-destructive",
  };
