import { Headphones, Pause, Play, Square } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { formatNumber } from "@/lib/format";
import type { RagDocument } from "@/lib/rag";

const MAX_AUDIO_CHARS = 6_000;

function scriptFor(document: RagDocument): string {
  return document.chunks
    .slice(0, 12)
    .map((chunk) => chunk.text)
    .join("\n\n")
    .slice(0, MAX_AUDIO_CHARS);
}

export function LibraryAudio({ documents }: { documents: readonly RagDocument[] }) {
  const activeDocuments = useMemo(
    () => documents.filter((document) => document.active),
    [documents],
  );
  const [selectedId, setSelectedId] = useState(activeDocuments[0]?.id ?? "");
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);

  const selected =
    activeDocuments.find((document) => document.id === selectedId) ?? activeDocuments[0] ?? null;

  useEffect(() => {
    if (activeDocuments.length === 0) {
      setSelectedId("");
      return;
    }
    if (!activeDocuments.some((document) => document.id === selectedId)) {
      setSelectedId(activeDocuments[0]?.id ?? "");
    }
  }, [activeDocuments, selectedId]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const stop = () => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setPlaying(false);
    setPaused(false);
  };

  const play = () => {
    if (!selected) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Este navegador no permite reproducir audio con voz.");
      return;
    }

    if (playing && paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      return;
    }

    window.speechSynthesis.cancel();
    const text = scriptFor(selected);
    if (!text.trim()) {
      toast.error("Esta fuente no tiene texto suficiente para leer.");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 0.95;
    utterance.onend = () => {
      setPlaying(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setPlaying(false);
      setPaused(false);
      toast.error("No se pudo reproducir la fuente.");
    };
    setPlaying(true);
    setPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const pause = () => {
    if (typeof window === "undefined" || !playing) return;
    window.speechSynthesis.pause();
    setPaused(true);
  };

  if (activeDocuments.length === 0) {
    return (
      <section className="rounded-xl border border-line bg-surface p-6 text-center">
        <Headphones className="mx-auto h-6 w-6 text-gold" aria-hidden="true" />
        <h2 className="mt-3 font-serif text-2xl text-foreground">Sin fuentes activas</h2>
        <p className="mx-auto mt-2 max-w-md font-serif text-sm leading-relaxed text-muted-foreground">
          Activa una fuente en la vista de lista para escucharla.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10">
          <Headphones className="h-5 w-5 text-gold" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-serif text-2xl text-foreground">Audio por fuente</h2>
          <p className="mt-1 font-serif text-sm leading-relaxed text-muted-foreground">
            Escucha una selección de la fuente con la voz del navegador. El texto no sale del
            dispositivo.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {activeDocuments.map((document) => (
          <button
            key={document.id}
            type="button"
            onClick={() => {
              stop();
              setSelectedId(document.id);
            }}
            aria-pressed={selected?.id === document.id}
            className={`max-w-full truncate rounded-lg border px-3 py-2 font-sans text-xs font-semibold transition-colors ${
              selected?.id === document.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-line bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            {document.name}
          </button>
        ))}
      </div>

      {selected ? (
        <div className="mt-5 rounded-xl border border-line bg-background p-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-gold">Fuente activa</p>
          <h3 className="mt-1 truncate font-serif text-xl text-foreground">{selected.name}</h3>
          <p className="mt-1 font-mono text-[10px] text-muted-foreground">
            {formatNumber(selected.chunks.length)} fragmentos ·{" "}
            {formatNumber(Math.min(MAX_AUDIO_CHARS, selected.chars))} caracteres de escucha
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={playing && !paused ? pause : play}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-mono text-xs text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {playing && !paused ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {playing && !paused ? "Pausar" : paused ? "Continuar" : "Escuchar fuente"}
            </button>
            <button
              type="button"
              onClick={stop}
              disabled={!playing}
              className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2.5 font-mono text-xs text-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              Detener
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
