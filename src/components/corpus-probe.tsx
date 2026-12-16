import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { extractQuote, retrieve, type RagHit, type RagIndex } from "@/lib/rag";

type Props = {
  index: RagIndex;
};

export function CorpusProbe({ index }: Props) {
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const [hits, setHits] = useState<RagHit[] | null>(null);

  useEffect(() => {
    setHits(null);
    setSearched("");
  }, [index]);

  const search = (event: FormEvent) => {
    event.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    setSearched(clean);
    setHits(retrieve(index, clean, { limit: 4 }));
  };

  return (
    <section className="mt-8 rounded-xl border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 font-serif text-2xl text-foreground">
        <Search className="h-5 w-5 text-gold" aria-hidden="true" />
        Probar la recuperación
      </h2>
      <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
        Escribe una idea y comprueba qué fragmentos recuperaría el Oráculo antes de formular la
        pregunta. Así ves el RAG por dentro: primero se busca, después se pregunta.
      </p>

      <form onSubmit={search} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ej.: obediencia y miedo a la autoridad"
          aria-label="Texto para probar la recuperación"
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2.5 font-serif text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-gold/50"
        />
        <button
          type="submit"
          disabled={index.chunks.length === 0}
          className="rounded-md border border-gold/30 px-4 py-2.5 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:opacity-50"
        >
          Recuperar
        </button>
      </form>

      {index.chunks.length === 0 ? (
        <p className="mt-3 font-mono text-xs text-muted-foreground">
          Añade al menos una fuente activa para probar la recuperación.
        </p>
      ) : null}

      {hits !== null ? (
        hits.length === 0 ? (
          <p className="mt-4 rounded-md border border-line bg-background p-3 font-serif text-base text-muted-foreground">
            No hay coincidencias suficientes. Prueba con otras palabras o revisa que las fuentes
            relevantes estén activas.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {hits.map((hit) => (
              <li key={hit.chunk.id} className="rounded-lg border border-gold/20 bg-background p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate font-mono text-[11px] text-gold">
                    {hit.chunk.docName} · fragmento {hit.chunk.index + 1}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    relevancia {hit.score.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1.5 font-serif text-base leading-snug text-foreground">
                  “{extractQuote(hit.chunk.text, searched, 320)}”
                </p>
                {hit.matchedTerms.length > 0 ? (
                  <p className="mt-2 flex flex-wrap gap-1">
                    {hit.matchedTerms.slice(0, 6).map((term) => (
                      <span
                        key={term}
                        className="rounded-full bg-gold/10 px-2 py-0.5 font-mono text-[10px] text-gold"
                      >
                        {term}
                      </span>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )
      ) : null}
    </section>
  );
}
