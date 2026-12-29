import type { LearningState, TutorPlanItem, TutorSummary } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function percent(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 100);
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function trendLabel(trend: number): TutorSummary["trendLabel"] {
  if (trend > 4) return "Subiendo";
  if (trend < -4) return "Bajando";
  return "Estable";
}

function levelFor(average: number): TutorSummary["level"] {
  if (average >= 85) {
    return {
      label: "Muy sólido",
      description: "Dominas la mayor parte del material y respondes con precisión.",
      orientative: true,
    };
  }
  if (average >= 70) {
    return {
      label: "Buen nivel",
      description: "Tienes una base fuerte; conviene cerrar los conceptos más débiles.",
      orientative: true,
    };
  }
  if (average >= 50) {
    return {
      label: "Base en construcción",
      description:
        "Vas entendiendo las ideas principales. El repaso regular marcará la diferencia.",
      orientative: true,
    };
  }
  return {
    label: "Empezando",
    description: "Aún hay poca práctica. Sigue estudiando y repite las preguntas falladas.",
    orientative: true,
  };
}

function materialFor(state: LearningState, conceptTag: string): string | null {
  const turn = [...state.turns].reverse().find((item) => item.conceptTags.includes(conceptTag));
  return turn?.sourceDocName ?? null;
}

export function buildTutorSummary(state: LearningState, now = new Date()): TutorSummary {
  const finished = state.attempts
    .filter((attempt) => attempt.finishedAt)
    .sort((left, right) => (left.finishedAt ?? "").localeCompare(right.finishedAt ?? ""));
  const scores = finished.map((attempt) => (attempt.total > 0 ? attempt.score / attempt.total : 0));
  const averageScore = percent(mean(scores));
  const lastThree = scores.slice(-3);
  const previousThree = scores.slice(-6, -3);
  const trend = Math.round((mean(lastThree) - mean(previousThree)) * 100);
  const conceptRows = [...state.mastery].sort((left, right) => right.attempts - left.attempts);
  const strongConcepts = conceptRows
    .filter((item) => item.attempts >= 3 && item.mastery >= 0.8)
    .map((item) => ({
      conceptTag: item.conceptTag,
      mastery: percent(item.mastery),
      attempts: item.attempts,
    }));
  const weakConcepts = conceptRows
    .filter((item) => item.attempts >= 3 && item.mastery < 0.5)
    .map((item) => ({
      conceptTag: item.conceptTag,
      mastery: percent(item.mastery),
      attempts: item.attempts,
    }));

  const reviewAnswers = state.reviews.filter((item) => item.lastResult !== null);
  const reviewImprovement =
    reviewAnswers.length === 0
      ? 0
      : percent(
          reviewAnswers.filter((item) => item.lastResult === "correct").length /
            reviewAnswers.length,
        );

  const activeDays = new Set(
    [
      ...state.turns.map((turn) => turn.createdAt),
      ...finished.map((attempt) => attempt.finishedAt ?? ""),
    ]
      .filter(Boolean)
      .map((date) => date.slice(0, 10))
      .filter((date) => now.getTime() - new Date(`${date}T00:00:00`).getTime() <= 7 * DAY_MS),
  );
  const answerTimes = finished.flatMap((attempt) =>
    attempt.answers.map((answer) => answer.timeMs).filter((time) => time > 0),
  );

  const plan: TutorPlanItem[] = [...conceptRows]
    .sort((left, right) => left.mastery - right.mastery || right.attempts - left.attempts)
    .slice(0, 3)
    .map((item) => ({
      conceptTag: item.conceptTag,
      mastery: percent(item.mastery),
      material: materialFor(state, item.conceptTag),
    }));

  const nextReview = state.reviews
    .map((item) => item.nextReviewAt)
    .filter((date) => new Date(date).getTime() >= now.getTime() - DAY_MS)
    .sort()[0];

  const level = levelFor(averageScore);
  const totalExams = finished.length;
  const narrative =
    totalExams === 0
      ? "Todavía no hay exámenes completados. En cuanto termines el primero, aquí verás tu evolución."
      : `Has completado ${totalExams} ${totalExams === 1 ? "examen" : "exámenes"}. Tu media es ${averageScore}% y tu tendencia es ${trendLabel(trend).toLowerCase()}. ${
          weakConcepts.length > 0
            ? `El plan se centra en ${weakConcepts
                .slice(0, 3)
                .map((item) => item.conceptTag)
                .join(", ")}.`
            : "No hay conceptos débiles con práctica suficiente: mantén el repaso."
        }`;

  return {
    averageScore,
    totalExams,
    trend,
    trendLabel: totalExams === 0 ? "Sin datos" : trendLabel(trend),
    strongConcepts,
    weakConcepts,
    reviewImprovement,
    consistencyDays: activeDays.size,
    averageTimeMs: Math.round(mean(answerTimes)),
    plan,
    nextReviewAt: nextReview ?? null,
    level,
    recentExams: finished
      .slice(-5)
      .reverse()
      .map((attempt) => ({
        id: attempt.id,
        score: attempt.score,
        total: attempt.total,
        date: attempt.finishedAt ?? attempt.startedAt,
      })),
    narrative,
  };
}
