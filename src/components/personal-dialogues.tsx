import { disciplineLabel } from "@/lib/lagrange";
import { Link } from "@tanstack/react-router";
import { ArrowRight, MessagesSquare, Trash2 } from "lucide-react";
import { useState } from "react";

import { dialogueTurnSchema } from "@/lib/content";
import { formatDateTime } from "@/lib/format";
import type { PersonalDialogue } from "@/lib/personal-area";

export function PersonalDialogues({
  dialogues,
  loading,
  deletingId,
  onDelete,
}: {
  dialogues: readonly PersonalDialogue[];
  loading: boolean;
  deletingId: string | null;
  onDelete: (id: string) => void;
}) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  return (
    <section aria-labelledby="personal-dialogues-title" className="mt-10">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <MessagesSquare className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
          <h2 id="personal-dialogues-title" className="font-serif text-2xl text-foreground">
            Mis diálogos
          </h2>
        </div>
        <Link
          to="/dialogues"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-gold underline-offset-4 hover:underline"
        >
          Nuevo diálogo
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-1 font-serif text-base text-muted-foreground">
        Conversaciones privadas asociadas a tu cuenta.
      </p>

      {loading ? (
        <p className="mt-4 rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
          Cargando tus diálogos…
        </p>
      ) : dialogues.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-gold/25 bg-surface p-5">
          <p className="font-serif text-lg text-foreground">Aún no has guardado ningún diálogo.</p>
          <p className="mt-1 font-serif text-base text-muted-foreground">
            Guarda una conversación desde Tutor o Laboratorio para consultarla aquí.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {dialogues.map((dialogue) => {
            const parsedTurns = dialogueTurnSchema.array().safeParse(dialogue.turns);
            const deleting = deletingId === dialogue.id;
            return (
              <details
                key={dialogue.id}
                className="group rounded-xl border border-line bg-surface p-4"
              >
                <summary className="cursor-pointer list-none">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-serif text-lg leading-tight text-foreground">
                        {dialogue.title}
                      </h3>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {disciplineLabel(dialogue.philosophy_id)} ·{" "}
                        {formatDateTime(dialogue.created_at)}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-gold group-open:hidden">
                      Abrir
                    </span>
                    <span className="hidden font-mono text-[10px] uppercase tracking-widest text-gold group-open:inline">
                      Cerrar
                    </span>
                  </div>
                </summary>
                {parsedTurns.success ? (
                  <ol className="mt-4 space-y-2 border-t border-line pt-4">
                    {parsedTurns.data.map((turn, index) => (
                      <li
                        key={`${dialogue.id}-${index}`}
                        className={`rounded-lg p-3 font-serif text-base leading-relaxed ${
                          turn.autor === "tu"
                            ? "bg-background text-foreground"
                            : "bg-gold/5 text-gold"
                        }`}
                      >
                        <span className="mb-1 block font-mono text-[9px] uppercase tracking-widest opacity-70">
                          {turn.autor === "tu" ? "Tú" : "Sistema"}
                        </span>
                        {turn.texto}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-4 border-t border-line pt-4 font-serif text-muted-foreground">
                    Este diálogo tiene un formato que no se puede mostrar.
                  </p>
                )}
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    if (confirmingId === dialogue.id) {
                      setConfirmingId(null);
                      onDelete(dialogue.id);
                    } else {
                      setConfirmingId(dialogue.id);
                    }
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-destructive/30 px-3 py-2 font-mono text-[11px] text-destructive hover:bg-destructive/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {deleting
                    ? "Eliminando…"
                    : confirmingId === dialogue.id
                      ? "Confirmar eliminación"
                      : "Eliminar diálogo"}
                </button>
              </details>
            );
          })}
        </div>
      )}
    </section>
  );
}
