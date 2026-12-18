import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Headphones,
  Loader2,
  Pause,
  Play,
  Podcast,
  RefreshCw,
  Sparkles,
  Square,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { SiteShell } from "@/components/site-shell";
import { getMyDialogues } from "@/lib/account.functions";
import { dialogueTurnSchema } from "@/lib/content";
import { grantLlmConsent, llmGateway } from "@/lib/llm-gateway.functions";
import { useLlmSession } from "@/lib/llm/hooks";
import { CONSENT_VERSION } from "@/lib/llm/types";
import {
  dialogueTranscript,
  localPodcastSummary,
  parsePodcastSummary,
  podcastScript,
  readPodcastSummaries,
  writePodcastSummary,
  type PodcastSummary,
  type SavedDialogue,
} from "@/lib/podcast";

export const Route = createFileRoute("/podcast")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
  },
  head: () => ({
    meta: [
      { title: "Podcast · Lagrange Workspace" },
      {
        name: "description",
        content: "Escucha tus diálogos guardados resumidos por la IA como episodios breves.",
      },
      { property: "og:title", content: "Podcast · Lagrange Workspace" },
      {
        property: "og:description",
        content: "Tus diálogos convertidos en episodios para escuchar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PodcastPage,
});

function episodeDate(value: string): string {
  return new Date(value).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function turnCount(turns: unknown): number {
  const parsed = dialogueTurnSchema.array().safeParse(turns);
  return parsed.success ? parsed.data.length : 0;
}

function PodcastPage() {
  const { session } = useLlmSession();
  const fetchDialogues = useServerFn(getMyDialogues);
  const requestSummary = useServerFn(llmGateway);
  const grantConsent = useServerFn(grantLlmConsent);
  const [summaries, setSummaries] = useState<Record<string, PodcastSummary>>({});
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  const dialogues = useQuery({
    queryKey: ["my-dialogues"],
    queryFn: () => fetchDialogues(),
    enabled: Boolean(session),
  });

  useEffect(() => {
    if (session?.user.id) setSummaries(readPodcastSummaries(session.user.id));
  }, [session?.user.id]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const generate = async (dialogue: SavedDialogue) => {
    if (!session) return;
    const transcript = dialogueTranscript(dialogue);
    if (!transcript) {
      toast.error("No se pudo leer la transcripción de este diálogo.");
      return;
    }

    const saveLocal = (message: string) => {
      const local = localPodcastSummary(dialogue);
      if (!local) {
        toast.error("No se pudo leer la transcripción de este diálogo.");
        return;
      }
      setSummaries((current) => ({ ...current, [dialogue.id]: local }));
      writePodcastSummary(session.user.id, dialogue.id, local);
      toast.info(message);
    };

    setGeneratingId(dialogue.id);
    try {
      const documentId = `dialogue:${dialogue.id}`;
      await grantConsent({
        data: { documentId, consentVersion: CONSENT_VERSION },
      });
      const result = await requestSummary({
        data: {
          task: "dialogue-summary",
          documentId,
          consentVersion: CONSENT_VERSION,
          source: transcript,
          focus: dialogue.title,
        },
      });

      if (!result.ok) {
        saveLocal(`${result.error.message} He creado un resumen local.`);
        return;
      }

      const summary = parsePodcastSummary(result.data, result.model);
      if (!summary) {
        saveLocal("La IA devolvió un resumen que no se pudo validar. He creado un resumen local.");
        return;
      }

      setSummaries((current) => ({ ...current, [dialogue.id]: summary }));
      writePodcastSummary(session.user.id, dialogue.id, summary);
      toast.success("Episodio generado.");
    } catch {
      saveLocal("No se pudo usar la IA. He creado un resumen local.");
    } finally {
      setGeneratingId(null);
    }
  };

  const stop = () => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setPlayingId(null);
    setPaused(false);
  };

  const togglePlayback = (dialogueId: string, summary: PodcastSummary) => {
    if (playingId !== dialogueId) {
      play(dialogueId, summary);
      return;
    }
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const play = (dialogueId: string, summary: PodcastSummary) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Este navegador no permite reproducir el podcast con voz.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(podcastScript(summary));
    utterance.lang = "es-ES";
    utterance.rate = 0.95;
    utterance.onend = () => {
      setPlayingId((current) => (current === dialogueId ? null : current));
      setPaused(false);
    };
    utterance.onerror = () => {
      setPlayingId((current) => (current === dialogueId ? null : current));
      setPaused(false);
      toast.error("No se pudo reproducir el episodio.");
    };
    setPlayingId(dialogueId);
    setPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <SiteShell>
      <section className="pt-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-gold">
          <Podcast className="h-3.5 w-3.5" aria-hidden="true" />
          Podcast
        </span>
        <h1 className="mt-4 font-serif text-4xl text-foreground sm:text-5xl">Podcast</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-lg leading-relaxed text-muted-foreground">
          Tus diálogos guardados, resumidos por la IA y convertidos en episodios breves para
          escuchar o leer.
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-gold/25 bg-gold/5 p-4">
        <p className="flex items-start gap-2 font-mono text-[11px] leading-relaxed text-gold">
          <Headphones className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Elige un diálogo guardado. La IA lo resume y lo convierte en un guion de podcast. El
            resumen se guarda en este navegador.
          </span>
        </p>
      </section>

      {dialogues.isLoading ? (
        <p className="mt-8 flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Cargando tus diálogos…
        </p>
      ) : null}

      {dialogues.isError ? (
        <p className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 p-4 font-serif text-base text-destructive">
          No se pudieron cargar tus diálogos. Vuelve a intentarlo desde la sección Diálogos.
        </p>
      ) : null}

      {dialogues.data?.length === 0 ? (
        <section className="mt-8 rounded-xl border border-line bg-surface p-5">
          <h2 className="font-serif text-2xl text-foreground">Todavía no hay episodios</h2>
          <p className="mt-2 font-serif text-base leading-relaxed text-muted-foreground">
            Guarda un diálogo desde la sección Diálogos y vuelve aquí para resumirlo.
          </p>
          <Link
            to="/dialogues"
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-gold/30 px-4 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10"
          >
            Ir a Diálogos
          </Link>
        </section>
      ) : null}

      <div className="mt-8 space-y-4">
        {dialogues.data?.map((dialogue, index) => {
          const summary = summaries[dialogue.id];
          const turns = turnCount(dialogue.turns);
          const isGenerating = generatingId === dialogue.id;
          const isPlaying = playingId === dialogue.id;

          return (
            <article key={dialogue.id} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-widest text-gold">
                  Episodio {String(index + 1).padStart(2, "0")}
                </p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  {episodeDate(dialogue.created_at)} · {turns} intervenciones
                  {summary?.model === "local" ? " · resumen local" : ""}
                </p>
              </div>

              <h2 className="mt-2 font-serif text-2xl leading-tight text-foreground">
                {summary?.title ?? dialogue.title}
              </h2>

              {summary ? (
                <>
                  <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">
                    {summary.summary}
                  </p>

                  <div className="mt-4 rounded-lg border border-gold/20 bg-background p-3">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-gold">
                      Ideas clave
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {summary.takeaways.map((idea) => (
                        <li
                          key={idea}
                          className="flex gap-2 font-serif text-sm leading-snug text-foreground"
                        >
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                          {idea}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-4 border-l-2 border-gold/40 pl-3 font-serif text-base italic leading-relaxed text-foreground">
                    {summary.question}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => togglePlayback(dialogue.id, summary)}
                      aria-pressed={isPlaying}
                      className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 font-mono text-xs text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      {isPlaying && !paused ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isPlaying ? (paused ? "Reanudar" : "Pausar") : "Escuchar"}
                    </button>
                    {isPlaying ? (
                      <button
                        type="button"
                        onClick={stop}
                        className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        Detener
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void generate(dialogue)}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      {isGenerating ? "Regenerando…" : "Regenerar resumen"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground">
                    Convierte este diálogo en un episodio: la IA extraerá el hilo, las ideas clave y
                    una pregunta final.
                  </p>
                  <button
                    type="button"
                    onClick={() => void generate(dialogue)}
                    disabled={isGenerating}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-gold/30 px-3 py-2 font-mono text-xs text-gold transition-colors hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isGenerating ? "Generando episodio…" : "Generar episodio con IA"}
                  </button>
                </>
              )}
            </article>
          );
        })}
      </div>

      <p className="mt-8 font-mono text-[11px] leading-relaxed text-muted-foreground">
        Al generar un episodio, la transcripción del diálogo se envía al proveedor de IA para
        resumirla. Si el proveedor no está disponible, se crea un resumen local sin enviar nada. El
        resumen se guarda en este navegador; el diálogo original sigue en tu cuenta.
      </p>
    </SiteShell>
  );
}
