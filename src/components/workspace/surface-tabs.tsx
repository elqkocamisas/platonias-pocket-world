import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  AudioLines,
  CalendarClock,
  FlaskConical,
  Headphones,
  Lightbulb,
  List,
  ListChecks,
  MessageCircle,
  Network,
} from "lucide-react";

type Tab = {
  id: string;
  render: () => ReactNode;
};

function SurfaceTabs({ label, tabs }: { label: string; tabs: readonly Tab[] }) {
  return (
    <nav
      aria-label={label}
      className="mt-4 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map(({ id, render }) => (
        <span key={id} className="shrink-0">
          {render()}
        </span>
      ))}
    </nav>
  );
}

const tabClass = (active: boolean) =>
  `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 font-sans text-xs font-semibold transition-colors ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-line bg-surface text-muted-foreground hover:bg-accent hover:text-foreground"
  }`;

export function LibraryTabs({ current }: { current: "lista" | "mapa" | "audio" }) {
  return (
    <SurfaceTabs
      label="Vistas de la biblioteca"
      tabs={[
        {
          id: "lista",
          render: () => (
            <Link
              to="/sources"
              search={{}}
              aria-current={current === "lista" ? "page" : undefined}
              className={tabClass(current === "lista")}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Lista
            </Link>
          ),
        },
        {
          id: "mapa",
          render: () => (
            <Link
              to="/map"
              aria-current={current === "mapa" ? "page" : undefined}
              className={tabClass(current === "mapa")}
            >
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Debate
            </Link>
          ),
        },
        {
          id: "audio",
          render: () => (
            <Link
              to="/sources"
              search={{ vista: "audio" }}
              aria-current={current === "audio" ? "page" : undefined}
              className={tabClass(current === "audio")}
            >
              <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
              Audio por fuente
            </Link>
          ),
        },
      ]}
    />
  );
}

export function TutorTabs({ current }: { current: "dialogo" | "laboratorio" | "podcast" }) {
  return (
    <SurfaceTabs
      label="Modos del tutor"
      tabs={[
        {
          id: "dialogo",
          render: () => (
            <Link
              to="/dialogues"
              aria-current={current === "dialogo" ? "page" : undefined}
              className={tabClass(current === "dialogo")}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Diálogo
            </Link>
          ),
        },
        {
          id: "laboratorio",
          render: () => (
            <Link
              to="/lab"
              aria-current={current === "laboratorio" ? "page" : undefined}
              className={tabClass(current === "laboratorio")}
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Laboratorio
            </Link>
          ),
        },
        {
          id: "podcast",
          render: () => (
            <Link
              to="/podcast"
              aria-current={current === "podcast" ? "page" : undefined}
              className={tabClass(current === "podcast")}
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              Podcast
            </Link>
          ),
        },
      ]}
    />
  );
}

export function StudyTabs({ current }: { current: "conceptos" | "preguntas" | "repaso" }) {
  return (
    <SurfaceTabs
      label="Vistas del estudio"
      tabs={[
        {
          id: "conceptos",
          render: () => (
            <Link
              to="/semantics"
              aria-current={current === "conceptos" ? "page" : undefined}
              className={tabClass(current === "conceptos")}
            >
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Mapa conceptual
            </Link>
          ),
        },
        {
          id: "preguntas",
          render: () => (
            <Link
              to="/study"
              aria-current={current === "preguntas" ? "page" : undefined}
              className={tabClass(current === "preguntas")}
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Preguntas
            </Link>
          ),
        },
        {
          id: "repaso",
          render: () => (
            <Link
              to="/aprender/repaso"
              aria-current={current === "repaso" ? "page" : undefined}
              className={tabClass(current === "repaso")}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Repaso
            </Link>
          ),
        },
      ]}
    />
  );
}
