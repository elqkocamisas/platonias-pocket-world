import { z } from "zod";

import { dialogueTurnSchema } from "./content";
import type { JsonValue } from "./llm/types";

export type SavedDialogue = {
  id: string;
  title: string;
  philosophy_id: string;
  turns: unknown;
  created_at: string;
};

export const podcastSummarySchema = z.object({
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(2_000),
  takeaways: z.array(z.string().trim().min(1).max(300)).min(1).max(6),
  question: z.string().trim().min(1).max(300),
  generatedAt: z.string(),
  model: z.string().optional(),
});

export type PodcastSummary = z.infer<typeof podcastSummarySchema>;

const CACHE_PREFIX = "lagrange-podcast";
const MAX_TRANSCRIPT_CHARS = 11_500;

function cacheKey(userId: string): string {
  return `${CACHE_PREFIX}-${userId}`;
}

export function dialogueTranscript(dialogue: SavedDialogue): string {
  const parsed = dialogueTurnSchema.array().safeParse(dialogue.turns);
  if (!parsed.success) return "";

  const lines = parsed.data.map(
    (turn) => `${turn.autor === "tu" ? "Persona" : "Lagrange"}: ${turn.texto}`,
  );
  const transcript = [`Título: ${dialogue.title}`, "", ...lines].join("\n\n");
  return transcript.slice(0, MAX_TRANSCRIPT_CHARS);
}

export function parsePodcastSummary(data: JsonValue, model?: string): PodcastSummary | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const parsed = podcastSummarySchema.safeParse({
    ...data,
    generatedAt: new Date().toISOString(),
    ...(model ? { model } : {}),
  });
  return parsed.success ? parsed.data : null;
}

export function readPodcastSummaries(userId: string): Record<string, PodcastSummary> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(cacheKey(userId));
    if (!raw) return {};
    const parsed = z.record(z.string(), podcastSummarySchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function writePodcastSummary(
  userId: string,
  dialogueId: string,
  summary: PodcastSummary,
): void {
  if (typeof localStorage === "undefined") return;
  try {
    const current = readPodcastSummaries(userId);
    localStorage.setItem(cacheKey(userId), JSON.stringify({ ...current, [dialogueId]: summary }));
  } catch {
    /* el resumen se mantiene en memoria si el navegador bloquea el almacenamiento */
  }
}

export function clearPodcastSummaries(userId: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(cacheKey(userId));
  } catch {
    /* el navegador puede bloquear el almacenamiento */
  }
}

export function podcastScript(summary: PodcastSummary): string {
  return [
    summary.title,
    summary.summary,
    `Ideas clave: ${summary.takeaways.join(". ")}.`,
    `Pregunta final: ${summary.question}`,
  ].join("\n\n");
}
