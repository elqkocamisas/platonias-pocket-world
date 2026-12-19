import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Library } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { formatDate, formatNumber } from "@/lib/format";
import type { RagDocument } from "@/lib/rag";

export function PersonalDocuments({
  documents,
  loading,
  onToggle,
}: {
  documents: readonly RagDocument[];
  loading: boolean;
  onToggle: (id: string) => Promise<void>;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  const toggle = async (id: string) => {
    setPendingId(id);
    try {
      await onToggle(id);
      toast.success("Uso de la fuente actualizado.");
    } catch {
      toast.error("No se pudo actualizar la fuente.");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section aria-labelledby="personal-documents-title" className="mt-10">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Library className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
          <h2 id="personal-documents-title" className="font-serif text-2xl text-foreground">
            Mis documentos
          </h2>
        </div>
        <Link
          to="/sources"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-gold underline-offset-4 hover:underline"
        >
          Gestionar
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-1 font-serif text-base text-muted-foreground">
        Se guardan únicamente en este dispositivo. Actívalos o exclúyelos del diálogo.
      </p>

      {loading ? (
        <p className="mt-4 rounded-xl border border-line bg-surface p-5 font-serif text-muted-foreground">
          Leyendo los documentos de este dispositivo…
        </p>
      ) : documents.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-gold/25 bg-surface p-5">
          <p className="font-serif text-lg text-foreground">Todavía no tienes documentos.</p>
          <p className="mt-1 font-serif text-base text-muted-foreground">
            Sube un ensayo, un capítulo o tus propias notas para trabajar sobre ellos.
          </p>
          <Link
            to="/sources"
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-mono text-xs text-primary-foreground hover:bg-primary/90"
          >
            Añadir mi primera fuente
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {documents.map((document) => (
            <li key={document.id} className="min-w-0 rounded-xl border border-line bg-surface p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <FileText className="h-4 w-4 text-gold" aria-hidden="true" />
                  <h3 className="mt-2 break-words font-serif text-lg leading-tight text-foreground">
                    {document.name}
                  </h3>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={document.active}
                  aria-label={`${document.active ? "Excluir" : "Incluir"} ${document.name}`}
                  disabled={pendingId === document.id}
                  onClick={() => void toggle(document.id)}
                  className={`relative mt-1 h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
                    document.active ? "border-gold/50 bg-gold/30" : "border-line bg-accent"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform ${
                      document.active
                        ? "translate-x-5 bg-gold"
                        : "translate-x-0 bg-muted-foreground"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p className="mt-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
                {formatNumber(document.chunks.length)} fragmentos · {formatDate(document.addedAt)}
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-gold">
                {document.active ? "Activo en el diálogo" : "Excluido del diálogo"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
