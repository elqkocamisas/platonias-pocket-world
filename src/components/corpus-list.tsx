import { FileCode2, FileJson, FileText, Layers, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { formatBytes, formatDate, formatNumber } from "@/lib/format";
import type { RagDocument } from "@/lib/rag";

const KIND_LABEL: Record<RagDocument["kind"], string> = {
  pdf: "PDF",
  texto: "Texto",
  html: "HTML",
  json: "JSON",
};

function KindIcon({ kind }: { kind: RagDocument["kind"] }) {
  if (kind === "json") return <FileJson className="h-4 w-4 text-gold" aria-hidden="true" />;
  if (kind === "html") return <FileCode2 className="h-4 w-4 text-gold" aria-hidden="true" />;
  return <FileText className="h-4 w-4 text-gold" aria-hidden="true" />;
}

type Props = {
  documents: readonly RagDocument[];
  onToggle: (id: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onClear: () => Promise<void>;
};

export function CorpusList({ documents, onToggle, onRemove, onClear }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const run = (action: Promise<void>, message: string) => {
    void action.catch(() => toast.error(message));
  };

  if (documents.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-5 font-serif text-base leading-relaxed text-muted-foreground">
        Todavía no hay fuentes. Sube un ensayo, un capítulo o tus propias notas para que el Oráculo
        formule preguntas sobre ese material en lugar de hacerlo en abstracto.
      </p>
    );
  }

  return (
    <div>
      <ul className="space-y-3">
        {documents.map((document) => (
          <li key={document.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <KindIcon kind={document.kind} />
                  <h3 className="truncate font-serif text-lg text-foreground">{document.name}</h3>
                </div>
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                  <span>{KIND_LABEL[document.kind]}</span>
                  <span>{formatNumber(document.chunks.length)} fragmentos</span>
                  <span>{formatNumber(document.chars)} caracteres</span>
                  <span>{formatBytes(document.size)}</span>
                  <span>{formatDate(document.addedAt)}</span>
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={document.active}
                aria-label={`${document.active ? "Excluir" : "Incluir"} ${document.name} de la mayéutica`}
                onClick={() => run(onToggle(document.id), "No se pudo actualizar la fuente.")}
                className={`relative mt-1 h-6 w-11 shrink-0 rounded-full border transition-colors ${
                  document.active ? "border-gold/50 bg-gold/30" : "border-line bg-accent"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full transition-transform ${
                    document.active
                      ? "left-0.5 translate-x-5 bg-gold"
                      : "left-0.5 translate-x-0 bg-muted-foreground"
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <details className="min-w-0 flex-1">
                <summary className="cursor-pointer font-mono text-xs text-gold">
                  Ver fragmentos indexados
                </summary>
                <ol className="mt-2 space-y-2">
                  {document.chunks.slice(0, 3).map((chunk) => (
                    <li
                      key={chunk.id}
                      className="rounded-md border border-line bg-background p-2.5 font-serif text-sm leading-snug text-muted-foreground"
                    >
                      <span className="mr-2 font-mono text-[10px] uppercase tracking-widest text-gold/80">
                        #{chunk.index + 1}
                      </span>
                      {chunk.text.slice(0, 320)}
                      {chunk.text.length > 320 ? "…" : ""}
                    </li>
                  ))}
                </ol>
                {document.chunks.length > 3 ? (
                  <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                    + {formatNumber(document.chunks.length - 3)} fragmentos más
                  </p>
                ) : null}
              </details>

              <button
                type="button"
                onClick={() => {
                  if (confirming === document.id) {
                    setConfirming(null);
                    run(onRemove(document.id), "No se pudo eliminar la fuente.");
                  } else {
                    setConfirming(document.id);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {confirming === document.id ? "Confirmar" : "Eliminar"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <Layers className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          {`${formatNumber(documents.filter((document) => document.active).length)} de ${formatNumber(
            documents.length,
          )} ${documents.length === 1 ? "fuente activa" : "fuentes activas"}`}
        </p>
        <button
          type="button"
          onClick={() => {
            if (confirmClear) {
              setConfirmClear(false);
              run(onClear(), "No se pudo vaciar el corpus.");
            } else {
              setConfirmClear(true);
            }
          }}
          className="font-mono text-[11px] text-muted-foreground underline-offset-4 hover:text-destructive hover:underline"
        >
          {confirmClear ? "Confirmar: borrar todo el corpus" : "Vaciar corpus"}
        </button>
      </div>
    </div>
  );
}
