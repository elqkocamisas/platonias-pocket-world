import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Headphones, MessagesSquare, Network } from "lucide-react";

const SERVICES = [
  {
    label: "Tutor",
    detail: "Pregunta a tus fuentes",
    to: "/dialogues" as const,
    Icon: MessagesSquare,
  },
  {
    label: "Mapa",
    detail: "Conceptos y citas",
    to: "/semantics" as const,
    Icon: Network,
  },
  {
    label: "Podcast",
    detail: "Escucha tus diálogos",
    to: "/podcast" as const,
    Icon: Headphones,
  },
];

export function SupportServices({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="servicios-title" className={className}>
      <div className="flex items-end justify-between gap-3">
        <h2 id="servicios-title" className="font-serif text-2xl text-foreground">
          Servicios
        </h2>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {SERVICES.map(({ label, detail, to, Icon }) => (
          <Link
            key={to}
            to={to}
            aria-label={`${label}: ${detail}`}
            className="flex min-h-24 items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-gold/40 hover:bg-accent/40"
          >
            <span className="min-w-0">
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
              <span className="mt-4 block font-serif text-xl text-foreground">{label}</span>
              <span className="mt-0.5 block font-sans text-xs font-semibold text-muted-foreground">
                {detail}
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
