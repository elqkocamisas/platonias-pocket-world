import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { LearningTabs } from "@/components/learning/learning-tabs";
import { SiteShell } from "@/components/site-shell";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { buildTutorSummary } from "@/lib/learning/report";
import { dueReviewItems, readyBatch } from "@/lib/learning/store";
import { useLearningState } from "@/lib/learning/use-learning";

export const Route = createFileRoute("/aprender/progreso")({
  head: () => ({
    meta: [
      { title: "Mi progreso · Aprender · Lagrange Academia" },
      {
        name: "description",
        content: "Tu avance, tus conceptos fuertes y el plan de estudio recomendado.",
      },
    ],
  }),
  component: ProgresoPage,
});

function percentLabel(value: number): string {
  return `${Math.max(0, Math.min(100, value))}%`;
}

function ProgresoPage() {
  const state = useLearningState();
  const summary = buildTutorSummary(state);
  const due = dueReviewItems(state).length;
  const ready = readyBatch(state);
  const alias = state.profile.alias.trim();

  useWorkspaceSync({
    document: null,
    concept: "Aprender · progreso",
    nextReviewAt: summary.nextReviewAt,
  });

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <span className="inline-block rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-sans text-[11px] font-bold uppercase tracking-widest text-gold">
          Aprender · Mi progreso
        </span>
        <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">
          {alias ? `Vas por buen camino, ${alias}` : "Tu progreso"}
        </h1>
        <p className="mt-2 max-w-2xl font-serif text-base leading-relaxed text-muted-foreground">
          Una lectura clara de lo que ya dominas y de lo que conviene practicar después.
        </p>
        <LearningTabs current="progreso" />
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Nota media"
          value={`${summary.averageScore}%`}
          detail={`${summary.totalExams} ${summary.totalExams === 1 ? "examen" : "exámenes"}`}
          Icon={ChartNoAxesCombined}
        />
        <MetricCard
          label="Tendencia"
          value={summary.trendLabel}
          detail={
            summary.totalExams < 2
              ? "Necesitas más exámenes"
              : `${summary.trend > 0 ? "+" : ""}${summary.trend} puntos`
          }
          Icon={summary.trend < 0 ? TrendingDown : TrendingUp}
        />
        <MetricCard
          label="Constancia"
          value={`${summary.consistencyDays}/7`}
          detail="días activos esta semana"
          Icon={Target}
        />
        <MetricCard
          label="Tiempo medio"
          value={
            summary.averageTimeMs > 0
              ? `${Math.round(summary.averageTimeMs / 1000)} s`
              : "Sin datos"
          }
          detail="por pregunta"
          Icon={Clock3}
        />
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
          Lectura del tutor
        </p>
        <p className="mt-2 max-w-3xl font-serif text-lg leading-relaxed text-foreground">
          {summary.narrative}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={ready ? "/aprender/examen" : "/aprender/estudio"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
          >
            {ready ? "Hacer el examen pendiente" : "Seguir estudiando"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/aprender/repaso"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
          >
            <RotateCcw className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Repasar {due > 0 ? `(${due})` : ""}
          </Link>
        </div>
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Conceptos fuertes
          </h2>
          {summary.strongConcepts.length === 0 ? (
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
              Aún no hay suficientes intentos para confirmar un concepto fuerte. Sigue practicando.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {summary.strongConcepts.map((item) => (
                <ConceptRow key={item.conceptTag} {...item} />
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <Target className="h-4 w-4 text-gold" aria-hidden="true" />
            Conceptos a reforzar
          </h2>
          {summary.weakConcepts.length === 0 ? (
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
              No hay conceptos débiles con práctica suficiente. Mantén el repaso para no perder lo
              aprendido.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {summary.weakConcepts.map((item) => (
                <ConceptRow key={item.conceptTag} {...item} weak />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-gold/30 bg-gold/5 p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
          Plan recomendado
        </p>
        <h2 className="mt-1 font-serif text-2xl text-foreground">Tus próximos 3 pasos</h2>
        {summary.plan.length === 0 ? (
          <p className="mt-2 font-sans text-sm text-muted-foreground">
            Termina un examen para que el tutor pueda prepararte un plan.
          </p>
        ) : (
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {summary.plan.map((item, index) => (
              <li key={item.conceptTag} className="rounded-xl border border-gold/20 bg-surface p-4">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/10 font-mono text-[11px] font-bold text-gold">
                  {index + 1}
                </span>
                <p className="mt-2 font-serif text-lg text-foreground">{item.conceptTag}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">
                  Dominio actual: {item.mastery}%
                </p>
                <p className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
                  {item.material
                    ? `Vuelve a «${item.material}».`
                    : "Repasa las preguntas de este concepto."}
                </p>
              </li>
            ))}
          </ol>
        )}
        {summary.nextReviewAt ? (
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            Próximo repaso: {new Date(summary.nextReviewAt).toLocaleDateString("es")}.
          </p>
        ) : null}
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-2xl text-foreground">Últimos exámenes</h2>
          {summary.recentExams.length === 0 ? (
            <p className="mt-2 font-sans text-sm text-muted-foreground">
              Todavía no hay exámenes corregidos.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {summary.recentExams.map((exam) => {
                const percent = exam.total > 0 ? Math.round((exam.score / exam.total) * 100) : 0;
                return (
                  <li
                    key={exam.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-background px-3 py-2.5"
                  >
                    <span className="font-sans text-sm font-semibold text-foreground">
                      {new Date(exam.date).toLocaleDateString("es")}
                    </span>
                    <span className="font-sans text-xs text-muted-foreground">
                      {exam.score}/{exam.total} · {percent}%
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-2xl text-foreground">Nivel orientativo</h2>
          <p className="mt-2 font-serif text-3xl text-gold">{summary.level.label}</p>
          <p className="mt-1 font-sans text-sm leading-relaxed text-muted-foreground">
            {summary.level.description}
          </p>
          <p className="mt-3 rounded-xl border border-line bg-background p-3 font-sans text-[11px] leading-relaxed text-muted-foreground">
            Es una estimación orientativa basada en tus exámenes. No es una nota oficial de PAU.
          </p>
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            Mejora tras repaso: {percentLabel(summary.reviewImprovement)} de aciertos en los
            reintentos.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}

function MetricCard({
  label,
  value,
  detail,
  Icon,
}: {
  label: string;
  value: string;
  detail: string;
  Icon: typeof ChartNoAxesCombined;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-serif text-2xl text-foreground">{value}</p>
      <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">{detail}</p>
    </div>
  );
}

function ConceptRow({
  conceptTag,
  mastery,
  attempts,
  weak = false,
}: {
  conceptTag: string;
  mastery: number;
  attempts: number;
  weak?: boolean;
}) {
  return (
    <li>
      <div className="flex items-center justify-between gap-2">
        <span className="font-sans text-sm font-semibold text-foreground">{conceptTag}</span>
        <span className="font-sans text-xs text-muted-foreground">{mastery}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-accent" aria-hidden="true">
        <div
          className={`h-full rounded-full ${weak ? "bg-gold" : "bg-emerald-600"}`}
          style={{ width: `${mastery}%` }}
        />
      </div>
      <p className="mt-1 font-sans text-[10px] text-muted-foreground">
        {attempts} {attempts === 1 ? "intento" : "intentos"}
      </p>
    </li>
  );
}
