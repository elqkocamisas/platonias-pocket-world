import { Link } from "@tanstack/react-router";
import { CalendarClock, FileText, Lightbulb } from "lucide-react";

import { useWorkspace } from "@/components/workspace/workspace-context";

function reviewLabel(value: string | null): string {
  if (!value) return "Sin repaso";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin repaso";

  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((startDate.getTime() - startToday.getTime()) / 86_400_000);

  if (days <= 0) return "Repaso hoy";
  if (days === 1) return "Repaso mañana";
  return `Repaso ${date.toLocaleDateString("es", { day: "numeric", month: "short" })}`;
}

const pillClass =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line/80 bg-surface px-2.5 py-1 font-sans text-[11px] font-semibold text-muted-foreground transition-colors hover:border-gold/40 hover:text-foreground";

export function ContextBar() {
  const { document, concept, nextReviewAt } = useWorkspace();
  const conceptTo =
    concept === "Mapa conceptual"
      ? "/semantics"
      : concept === "Mapa de debate"
        ? "/map"
        : concept === "Repaso"
          ? "/aprender/repaso"
          : concept?.startsWith("Aprender · estudio")
            ? "/aprender/estudio"
            : concept?.startsWith("Aprender · examen")
              ? "/aprender/examen"
              : concept?.startsWith("Aprender · repaso")
                ? "/aprender/repaso"
                : concept?.startsWith("Aprender · progreso")
                  ? "/aprender/progreso"
                  : concept?.startsWith("Aprender")
                    ? "/aprender"
                    : concept === "Tutor"
                      ? "/dialogues"
                      : "/study";

  return (
    <div className="bg-background/95">
      <div
        aria-label="Contexto activo"
        className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
      >
        <Link to="/sources" className={pillClass} title={document?.name ?? "Sin fuente activa"}>
          <FileText className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
          <span className="max-w-[15rem] truncate">{document?.name ?? "Sin fuente activa"}</span>
        </Link>
        <Link to={concept ? conceptTo : "/sources"} className={pillClass}>
          <Lightbulb className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
          <span className="max-w-[14rem] truncate">{concept ?? "Sin tema activo"}</span>
        </Link>
        <Link to="/aprender/repaso" className={pillClass}>
          <CalendarClock className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
          <span>{reviewLabel(nextReviewAt)}</span>
        </Link>
      </div>
    </div>
  );
}
