import { beforeEach, describe, expect, it } from "vitest";

import {
  dialogueTranscript,
  localPodcastSummary,
  parsePodcastSummary,
  podcastScript,
  readPodcastSummaries,
  writePodcastSummary,
  type SavedDialogue,
} from "@/lib/podcast";

const dialogue: SavedDialogue = {
  id: "dialogo-1",
  title: "Miedo y autoridad",
  philosophy_id: "miedo",
  created_at: "2026-12-16T10:00:00.000Z",
  turns: [
    { autor: "tu", texto: "¿Por qué obedecemos?" },
    { autor: "oraculo", texto: "El miedo a la autoridad organiza la obediencia." },
  ],
};

beforeEach(() => {
  localStorage.clear();
});

describe("podcast de diálogos", () => {
  it("convierte los turnos guardados en una transcripción legible", () => {
    const transcript = dialogueTranscript(dialogue);
    expect(transcript).toContain("Título: Miedo y autoridad");
    expect(transcript).toContain("Persona: ¿Por qué obedecemos?");
    expect(transcript).toContain("Lagrange: El miedo a la autoridad");
  });

  it("valida el resumen de la IA y construye el guion de audio", () => {
    const summary = parsePodcastSummary({
      title: "Miedo y obediencia",
      summary: "El diálogo explora por qué el miedo organiza la obediencia.",
      takeaways: ["El miedo produce obediencia automática.", "La autoridad necesita el castigo."],
      question: "¿Qué obedeces por miedo?",
    });

    expect(summary).not.toBeNull();
    expect(podcastScript(summary!)).toContain("Pregunta final: ¿Qué obedeces por miedo?");
  });

  it("crea un resumen local cuando la IA no está disponible", () => {
    const summary = localPodcastSummary(dialogue);

    expect(summary).not.toBeNull();
    expect(summary?.model).toBe("local");
    expect(summary?.title).toBe("¿Por qué obedecemos?");
    expect(summary?.takeaways.length).toBeGreaterThan(0);
    expect(podcastScript(summary!)).toContain("Pregunta final: ¿Por qué obedecemos?");
  });

  it("rechaza resúmenes incompletos", () => {
    expect(parsePodcastSummary({ title: "Sin cuerpo" })).toBeNull();
    expect(
      parsePodcastSummary({
        title: "Válido",
        summary: "Resumen",
        takeaways: [],
        question: "¿Pregunta?",
      }),
    ).toBeNull();
  });

  it("guarda los resúmenes por usuario y diálogo", () => {
    const summary = parsePodcastSummary({
      title: "Episodio",
      summary: "Resumen breve.",
      takeaways: ["Una idea"],
      question: "¿Y ahora?",
    });

    writePodcastSummary("user-a", dialogue.id, summary!);

    expect(readPodcastSummaries("user-a")[dialogue.id]?.title).toBe("Episodio");
    expect(readPodcastSummaries("user-b")).toEqual({});
  });
});
