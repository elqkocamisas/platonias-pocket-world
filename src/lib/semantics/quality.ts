import { isVerifiedCitation, normalizeCitationText } from "./citations";

function normalizeForOverlap(value: string): string {
  return normalizeCitationText(value)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function questionLeaksAnswer(prompt: string, answer: string): boolean {
  const normalizedPrompt = normalizeForOverlap(prompt);
  const normalizedAnswer = normalizeForOverlap(answer);
  if (normalizedAnswer.length >= 8 && normalizedPrompt.includes(normalizedAnswer)) return true;
  const answerTerms = normalizedAnswer.split(" ").filter((term) => term.length >= 4);
  if (answerTerms.length === 0) return false;
  const promptTerms = new Set(normalizedPrompt.split(" "));
  const covered = answerTerms.filter((term) => promptTerms.has(term)).length;
  return covered / answerTerms.length >= 0.8;
}

export function isAcceptableQuestion(
  prompt: string,
  answer: string,
  citation: string,
  source: string,
): boolean {
  if (prompt.length < 12 || answer.length < 3) return false;
  if (!isVerifiedCitation(citation, source)) return false;
  return !questionLeaksAnswer(prompt, answer);
}
