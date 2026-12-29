import type { ExamQuestion, StudyTurn } from "./types";

const MIN_OPTION_CHARS = 12;

const FALLBACK_OPTIONS = [
  "No se menciona en el material.",
  "La idea contraria a la que defiende el texto.",
  "Un ejemplo que no responde a la pregunta.",
];

function compact(text: string, maxChars = 190): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trim()}…`;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values.filter((value) => value.length >= MIN_OPTION_CHARS))];
}

function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) {
    value = (value * 31 + text.charCodeAt(index)) >>> 0;
  }
  return value;
}

function optionOrder(
  correct: string,
  distractors: readonly string[],
  correctIndex: 0 | 1 | 2,
): [string, string, string] {
  const options: string[] = [];
  let nextDistractor = 0;
  for (let index = 0; index < 3; index += 1) {
    options[index] =
      index === correctIndex ? correct : (distractors[nextDistractor++] ?? FALLBACK_OPTIONS[0]!);
  }
  return options as [string, string, string];
}

export function buildExamQuestions(turns: readonly StudyTurn[], batchId: string): ExamQuestion[] {
  const usable = turns.filter(
    (turn) => turn.question.trim().length > 0 && (turn.sourceQuote || turn.answer),
  );
  if (usable.length < 40) {
    throw new Error("Necesitamos 40 intercambios para preparar el examen.");
  }

  return usable.slice(0, 40).map((turn, index) => {
    const correct = compact(turn.sourceQuote ?? turn.answer);
    const pool = usable
      .filter((item) => item.id !== turn.id)
      .map((item) => compact(item.sourceQuote ?? item.answer))
      .filter((option) => option !== correct);
    const distractors = unique(pool).slice(0, 2);
    while (distractors.length < 2) {
      distractors.push(FALLBACK_OPTIONS[distractors.length % FALLBACK_OPTIONS.length]!);
    }

    const correctIndex = (hash(turn.id) % 3) as 0 | 1 | 2;
    const conceptTag = turn.conceptTags[0] ?? "General";
    const source = turn.sourceDocName ? `«${turn.sourceDocName}»` : "tu material";
    const stem = `¿Qué idea de ${source} responde mejor a «${compact(turn.question, 95)}»?`;

    return {
      id: `exam-${batchId}-${index + 1}`,
      batchId,
      position: index + 1,
      stem,
      options: optionOrder(correct, distractors, correctIndex),
      correctIndex,
      explanation: `La respuesta correcta se apoya en ${source}: «${correct}».`,
      sourceTurnId: turn.id,
      conceptTag,
    };
  });
}

export function questionsForBatch(
  questions: readonly ExamQuestion[],
  batchId: string,
): ExamQuestion[] {
  return questions
    .filter((question) => question.batchId === batchId)
    .sort((left, right) => left.position - right.position);
}
