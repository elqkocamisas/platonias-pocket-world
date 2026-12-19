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

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function trimTo(value: string, max: number): string {
  const text = normalizeText(value);
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function splitSentences(value: string): string[] {
  return normalizeText(value)
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean);
}

export function localPodcastSummary(dialogue: SavedDialogue): PodcastSummary | null {
  const parsed = dialogueTurnSchema.array().safeParse(dialogue.turns);
  if (!parsed.success || parsed.data.length === 0) return null;

  const userTurns = parsed.data.filter((turn) => turn.autor === "tu");
  const systemTurns = parsed.data.filter((turn) => turn.autor === "oraculo");
  const sentences = systemTurns.flatMap((turn) => splitSentences(turn.texto));
  const useful = [...new Set(sentences.filter((sentence) => sentence.length >= 40))];
  const takeaways = (useful.length > 0 ? useful : sentences).slice(0, 4).map((s) => trimTo(s, 280));
  const summarySource =
    useful.slice(0, 3).join(" ") || systemTurns.map((turn) => turn.texto).join(" ");
  const summary =
    trimTo(summarySource, 2_000) || trimTo(dialogue.title, 2_000) || "Resumen del diálogo.";
  const title = trimTo(userTurns[0]?.texto || dialogue.title || "Diálogo", 160);
  const question = trimTo(
    userTurns.at(-1)?.texto || "¿Qué idea de este diálogo quieres llevar contigo?",
    300,
  );

  return {
    title,
    summary,
    takeaways: takeaways.length > 0 ? takeaways : [trimTo(summary, 280)],
    question,
    generatedAt: new Date().toISOString(),
    model: "local",
  };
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
