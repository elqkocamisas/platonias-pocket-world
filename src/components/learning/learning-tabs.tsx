import { Link } from "@tanstack/react-router";
import { ChartNoAxesCombined, ListChecks, MessageCircle, RotateCcw } from "lucide-react";

const TABS = [
  { id: "estudio", label: "Estudio", to: "/aprender/estudio", Icon: MessageCircle },
  { id: "examen", label: "Examen", to: "/aprender/examen", Icon: ListChecks },
  { id: "repaso", label: "Repaso", to: "/aprender/repaso", Icon: RotateCcw },
  { id: "progreso", label: "Mi progreso", to: "/aprender/progreso", Icon: ChartNoAxesCombined },
] as const;

export function LearningTabs({ current }: { current: (typeof TABS)[number]["id"] }) {
  return (
    <nav
      aria-label="Secciones de aprendizaje"
      className="mt-4 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {TABS.map(({ id, label, to, Icon }) => {
        const active = current === id;
        return (
          <Link
            key={id}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 font-sans text-xs font-semibold transition-colors ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-line bg-surface text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
