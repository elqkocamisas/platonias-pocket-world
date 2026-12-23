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
    description: "Estamos guardando la fuente en tu centro.",
    tone: "progress",
  },
  queued: {
    label: "Preparando análisis",
    description: "La fuente espera su turno para preparar conceptos y preguntas.",
    tone: "neutral",
  },
  analyzing: {
    label: "En análisis",
    description: "Estamos preparando conceptos, preguntas y citas.",
    tone: "progress",
  },
  pending_audit: {
    label: "Pendiente de revisión",
    description: "El análisis ha terminado y espera la revisión del administrador.",
    tone: "warning",
  },
  approved: {
    label: "Publicada",
    description: "La fuente y sus preguntas ya están disponibles para estudiar.",
    tone: "success",
  },
  rejected: {
    label: "Necesita cambios",
    description: "La revisión ha pedido cambios. Puedes volver a intentarlo.",
    tone: "danger",
  },
  failed: {
    label: "No se pudo analizar",
    description: "No se pudo completar el análisis. Puedes reintentarlo.",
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
