import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { SiteShell } from "@/components/site-shell";
import { useWorkspaceSync } from "@/components/workspace/workspace-context";
import { buildTutorSummary } from "@/lib/learning/report";
import { dueReviewItems, readyBatch, saveLearningAlias } from "@/lib/learning/store";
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
  const [name, setName] = useState(state.profile.alias);

  useEffect(() => {
    setName(state.profile.alias);
  }, [state.profile.alias]);

  useWorkspaceSync({
    document: null,
    concept: "Aprender · progreso",
    nextReviewAt: summary.nextReviewAt,
  });

  return (
    <SiteShell>
      <section className="pt-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", to: "/" },
            { label: "Aprender", to: "/aprender" },
            { label: "Progreso" },
          ]}
        />
        <h1 className="font-serif text-4xl text-foreground sm:text-5xl">Progreso</h1>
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
            summary.totalExams < 2 ? "Sin datos" : `${summary.trend > 0 ? "+" : ""}${summary.trend}`
          }
          Icon={summary.trend < 0 ? TrendingDown : TrendingUp}
        />
        <MetricCard
          label="Constancia"
          value={`${summary.consistencyDays}/7`}
          detail="días"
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

      <section className="mt-4 max-w-xs">
        <label className="block">
          <span className="font-sans text-[11px] font-semibold text-muted-foreground">Nombre</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => void saveLearningAlias(name)}
            placeholder="Tu nombre"
            className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 font-serif text-base text-foreground outline-none focus:border-gold/50"
          />
        </label>
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">Tutor</p>
        <p className="mt-2 max-w-3xl font-serif text-lg leading-relaxed text-foreground">
          {summary.narrative}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={ready ? "/aprender/examen" : "/aprender/estudio"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground"
          >
            {ready ? "Examen" : "Estudiar"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/aprender/repaso"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground hover:bg-accent"
          >
            <RotateCcw className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Repaso {due > 0 ? `(${due})` : ""}
          </Link>
        </div>
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Fuertes
          </h2>
          {summary.strongConcepts.length === 0 ? (
            <p className="mt-2 font-sans text-sm text-muted-foreground">Sin datos</p>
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
            <Target className="h-4 w-4 text-gold" aria-hidden="true" />A reforzar
          </h2>
          {summary.weakConcepts.length === 0 ? (
            <p className="mt-2 font-sans text-sm text-muted-foreground">Sin datos</p>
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
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">Plan</p>
        <h2 className="mt-1 font-serif text-2xl text-foreground">Próximos pasos</h2>
        {summary.plan.length === 0 ? (
          <p className="mt-2 font-sans text-sm text-muted-foreground">Sin plan</p>
        ) : (
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {summary.plan.map((item, index) => (
              <li key={item.conceptTag} className="rounded-xl border border-gold/20 bg-surface p-4">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/10 font-mono text-[11px] font-bold text-gold">
                  {index + 1}
                </span>
                <p className="mt-2 font-serif text-lg text-foreground">{item.conceptTag}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">{item.mastery}%</p>
                <p className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
                  {item.material ? `«${item.material}»` : "Repaso"}
                </p>
              </li>
            ))}
          </ol>
        )}
        {summary.nextReviewAt ? (
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            Próximo: {new Date(summary.nextReviewAt).toLocaleDateString("es")}
          </p>
        ) : null}
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-serif text-2xl text-foreground">Exámenes</h2>
          {summary.recentExams.length === 0 ? (
            <p className="mt-2 font-sans text-sm text-muted-foreground">Sin exámenes</p>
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
          <h2 className="font-serif text-2xl text-foreground">Nivel</h2>
          <p className="mt-2 font-serif text-3xl text-gold">{summary.level.label}</p>
          <p className="mt-1 font-sans text-xs text-muted-foreground">Orientativo</p>
          <p className="mt-3 font-sans text-xs text-muted-foreground">
            Repaso: {percentLabel(summary.reviewImprovement)}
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
