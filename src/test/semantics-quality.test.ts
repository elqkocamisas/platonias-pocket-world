import { describe, expect, it } from "vitest";

import { isAcceptableQuestion, questionLeaksAnswer } from "@/lib/semantics/quality";

const SOURCE = "El miedo a la autoridad organiza la obediencia.";

describe("semántica: calidad de preguntas", () => {
  it("rechaza preguntas que contienen la respuesta", () => {
    expect(questionLeaksAnswer("¿Qué organiza el miedo?", "La obediencia.")).toBe(false);
    expect(questionLeaksAnswer("El miedo organiza la obediencia", "La obediencia.")).toBe(true);
  });

  it("exige cita verificada y enunciado suficiente", () => {
    expect(isAcceptableQuestion("¿Qué organiza el miedo?", "La obediencia.", SOURCE, SOURCE)).toBe(
      true,
    );
    expect(
      isAcceptableQuestion("¿Qué organiza el miedo?", "La obediencia.", "inventada", SOURCE),
    ).toBe(false);
    expect(isAcceptableQuestion("¿Y?", "La obediencia.", SOURCE, SOURCE)).toBe(false);
  });
});
