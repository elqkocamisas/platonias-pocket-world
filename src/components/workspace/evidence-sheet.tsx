import { Link } from "@tanstack/react-router";
import { BookOpen, Quote, Search } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWorkspace } from "@/components/workspace/workspace-context";
import type { RagCitation } from "@/lib/rag";

export function EvidenceButton({
  citation,
  label = "Ver evidencia",
  className,
}: {
  citation: RagCitation;
  label?: string;
  className?: string;
}) {
  const { openEvidence } = useWorkspace();
  return (
    <button
      type="button"
      onClick={() => openEvidence(citation)}
      className={
        className ??
        "inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-gold underline-offset-4 transition-colors hover:underline"
      }
    >
      <Search className="h-3 w-3" aria-hidden="true" />
      {label}
    </button>
  );
}

export function EvidenceSheet() {
  const { evidence, closeEvidence } = useWorkspace();

  return (
    <Sheet open={Boolean(evidence)} onOpenChange={(open) => (!open ? closeEvidence() : undefined)}>
      <SheetContent side="right" className="w-[min(92vw,26rem)] overflow-y-auto p-0">
        <div className="flex min-h-full flex-col">
          <SheetHeader className="border-b border-line bg-gold/5 p-5 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
              Drawer de evidencia
            </p>
            <SheetTitle className="mt-1 font-serif text-3xl">Pasaje recuperado</SheetTitle>
            <SheetDescription className="font-serif text-sm text-muted-foreground">
              Documento, cita y relevancia del fragmento que sostiene la pregunta.
            </SheetDescription>
          </SheetHeader>

          {evidence ? (
            <div className="flex-1 space-y-5 p-5">
              <div className="rounded-xl border border-line bg-surface p-4">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-gold">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {evidence.docName}
                </p>
                <blockquote className="mt-3 border-l-2 border-gold/40 pl-3 font-serif text-base leading-relaxed text-foreground">
                  <Quote className="mb-1 h-4 w-4 text-gold/70" aria-hidden="true" />
                  {`“${evidence.quote}”`}
                </blockquote>
                <p className="mt-3 font-mono text-[10px] text-muted-foreground">
                  Relevancia BM25 · {evidence.score.toFixed(2)}
                </p>
              </div>

              <div className="grid gap-2">
                <Link
                  to="/sources"
                  onClick={closeEvidence}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2.5 font-sans text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Abrir biblioteca
                </Link>
                <Link
                  to="/study"
                  onClick={closeEvidence}
                  className="inline-flex items-center justify-center rounded-lg border border-line px-4 py-2.5 font-sans text-xs font-bold text-foreground transition-colors hover:bg-accent"
                >
                  Practicar este concepto
                </Link>
              </div>

              <p className="rounded-lg border border-gold/20 bg-gold/5 p-3 font-mono text-[10px] leading-relaxed text-gold">
                La cita se recupera localmente del índice BM25 del corpus. No se envía el documento
                al servidor.
              </p>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
