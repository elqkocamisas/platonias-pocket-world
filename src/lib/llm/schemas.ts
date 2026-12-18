import type { JsonValue, LlmTask } from "./types";

type Validation = { ok: true; data: JsonValue } | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function isTextArray(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= maxItems &&
    value.every((item) => isText(item, maxLength))
  );
}

function validateConcepts(data: unknown): Validation {
  if (!isRecord(data) || !Array.isArray(data["concepts"])) {
    return { ok: false, message: "Falta el array de conceptos." };
  }
  if (data["concepts"].length === 0 || data["concepts"].length > 20) {
    return { ok: false, message: "El número de conceptos no es válido." };
  }
  for (const concept of data["concepts"]) {
    if (!isRecord(concept)) return { ok: false, message: "Un concepto no es un objeto." };
    if (!isText(concept["label"], 120))
      return { ok: false, message: "Etiqueta de concepto inválida." };
    if (!isText(concept["definition"], 600)) return { ok: false, message: "Definición inválida." };
    if (!isTextArray(concept["keywords"], 8, 80))
      return { ok: false, message: "Palabras clave inválidas." };
    if (
      !Number.isInteger(concept["importance"]) ||
      Number(concept["importance"]) < 1 ||
      Number(concept["importance"]) > 3
    ) {
      return { ok: false, message: "Importancia inválida." };
    }
    if (!isText(concept["citation"], 600)) return { ok: false, message: "Cita inválida." };
  }
  return { ok: true, data: data as JsonValue };
}

function validateQuestions(data: unknown): Validation {
  if (!isRecord(data) || !Array.isArray(data["questions"])) {
    return { ok: false, message: "Falta el array de preguntas." };
  }
  if (data["questions"].length === 0 || data["questions"].length > 10) {
    return { ok: false, message: "El número de preguntas no es válido." };
  }
  for (const question of data["questions"]) {
    if (!isRecord(question)) return { ok: false, message: "Una pregunta no es un objeto." };
    if (!isText(question["prompt"], 500)) return { ok: false, message: "Enunciado inválido." };
    if (!isText(question["answer"], 600))
      return { ok: false, message: "Respuesta de referencia inválida." };
    if (!isText(question["citation"], 600)) return { ok: false, message: "Cita inválida." };
  }
  return { ok: true, data: data as JsonValue };
}

function validateEvaluation(data: unknown): Validation {
  if (!isRecord(data)) return { ok: false, message: "La evaluación no es un objeto." };
  const verdict = data["verdict"];
  if (verdict !== "correct" && verdict !== "partial" && verdict !== "incorrect") {
    return { ok: false, message: "Veredicto inválido." };
  }
  const score = data["score"];
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 1) {
    return { ok: false, message: "Puntuación inválida." };
  }
  if (!isText(data["reason"], 900)) return { ok: false, message: "Razonamiento inválido." };
  if (data["citation"] !== undefined && !isText(data["citation"], 600)) {
    return { ok: false, message: "Cita inválida." };
  }
  return { ok: true, data: data as JsonValue };
}

function validateDialogueSummary(data: unknown): Validation {
  if (!isRecord(data)) return { ok: false, message: "El resumen no es un objeto." };
  if (!isText(data["title"], 160)) return { ok: false, message: "Título inválido." };
  if (!isText(data["summary"], 2_000)) return { ok: false, message: "Resumen inválido." };
  if (
    !Array.isArray(data["takeaways"]) ||
    data["takeaways"].length < 1 ||
    data["takeaways"].length > 6 ||
    !data["takeaways"].every((item) => isText(item, 300))
  ) {
    return { ok: false, message: "Ideas clave inválidas." };
  }
  if (!isText(data["question"], 300)) return { ok: false, message: "Pregunta final inválida." };
  return { ok: true, data: data as JsonValue };
}

function validateExplanation(data: unknown): Validation {
  if (!isRecord(data)) return { ok: false, message: "La explicación no es un objeto." };
  if (!isText(data["explanation"], 1_500)) return { ok: false, message: "Explicación inválida." };
  if (!isTextArray(data["citations"], 8, 600)) return { ok: false, message: "Citas inválidas." };
  return { ok: true, data: data as JsonValue };
}

export function validateTaskData(task: LlmTask, data: unknown): Validation {
  switch (task) {
    case "concept-extraction":
      return validateConcepts(data);
    case "question-generation":
      return validateQuestions(data);
    case "answer-evaluation":
      return validateEvaluation(data);
    case "explanation":
      return validateExplanation(data);
    case "dialogue-summary":
      return validateDialogueSummary(data);
  }
}
