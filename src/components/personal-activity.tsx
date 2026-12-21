import { Activity, FileText, GraduationCap, MessagesSquare } from "lucide-react";

import { formatDateTime } from "@/lib/format";
import type { PersonalActivityItem } from "@/lib/personal-area";

const ICONS = {
  document: FileText,
  dialogue: MessagesSquare,
  study: GraduationCap,
} as const;

export function PersonalActivity({
  items,
  loading,
}: {
  items: readonly PersonalActivityItem[];
  loading: boolean;
}) {
  return (
    <section aria-labelledby="personal-activity-title" className="mt-10">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-gold" aria-hidden="true" />
        <h2 id="personal-activity-title" className="font-serif text-2xl text-foreground">
          Actividad reciente
        </h2>
      </div>
      <p className="mt-1 font-serif text-base text-muted-foreground">
        Últimos movimientos de tus fuentes, tus diálogos y tus sesiones de estudio.
      </p>

      {loading ? (
        <p className="mt-4 rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
          Reuniendo tu actividad…
        </p>
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-gold/25 bg-surface p-5">
          <p className="font-serif text-lg text-foreground">Tu espacio está listo para empezar.</p>
          <p className="mt-1 font-serif text-base leading-relaxed text-muted-foreground">
            Añade una fuente, inicia un diálogo o completa una sesión para ver aquí tu recorrido.
          </p>
        </div>
      ) : (
        <ol className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
          {items.map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <li
                key={item.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-b border-line p-4 last:border-b-0"
              >
                <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-gold/10">
                  <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-col gap-1 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-3">
                    <h3 className="font-serif text-lg leading-tight text-foreground">{item.title}</h3>
                    <time
                      dateTime={item.occurredAt}
                      className="whitespace-nowrap font-mono text-[10px] text-muted-foreground"
                    >
                      {formatDateTime(item.occurredAt)}
                    </time>
                  </div>
                  <p className="mt-1 break-words font-serif text-base text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
