import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { ACCEPT_ATTRIBUTE, ACCEPTED_LABEL, MAX_FILE_BYTES } from "@/lib/rag-files";
import { MAX_DOCUMENTS, type RagCorpus } from "@/lib/rag-store";
import { formatBytes, formatNumber } from "@/lib/format";

type Props = {
  corpus: RagCorpus;
  compact?: boolean;
};

export function SourceUploader({ corpus, compact = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const processFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;

    setErrors([]);
    setWarnings([]);
    setLastAdded(null);

    try {
      const result = await corpus.addFiles(list);

      setErrors(result.errors);
      setWarnings(result.warnings);
      if (result.added > 0) {
        setLastAdded(
          result.added === 1
            ? "Fuente indexada. El Laboratorio ya puede citarla."
            : `${formatNumber(result.added)} fuentes indexadas. El Laboratorio ya puede citarlas.`,
        );
      }
    } catch {
      setErrors(["No se pudieron procesar los archivos. Inténtalo de nuevo."]);
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void processFiles(event.dataTransfer.files);
  };

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-xl border border-dashed text-center transition-colors ${
          dragging ? "border-gold bg-gold/10" : "border-gold/30 bg-surface"
        } ${compact ? "p-4" : "p-6"}`}
      >
        <UploadCloud className="mx-auto h-7 w-7 text-gold" aria-hidden="true" />
        <p className="mt-2 font-serif text-lg text-foreground">
          Arrastra tus fuentes o elige archivos
        </p>
        <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {`${ACCEPTED_LABEL} · hasta ${formatBytes(MAX_FILE_BYTES)} por archivo · máx. ${MAX_DOCUMENTS} fuentes`}
        </p>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          className="sr-only"
          onChange={(event) => void processFiles(event.target.files)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={corpus.upload !== null}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 font-mono text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {corpus.upload ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {corpus.upload ? "Procesando…" : "Elegir archivos"}
        </button>

        <p className="mt-3 font-mono text-[11px] text-muted-foreground" aria-live="polite">
          {corpus.upload
            ? `${corpus.upload.stage === "leyendo" ? "Leyendo" : "Indexando"} «${corpus.upload.name}»…`
            : "El texto se procesa en tu dispositivo. Nada se envía al servidor."}
        </p>
      </div>

      {lastAdded ? (
        <p
          className="mt-3 rounded-md border border-gold/25 bg-gold/10 px-3 py-2 font-mono text-xs text-gold"
          role="status"
        >
          {lastAdded}
        </p>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="mt-3 space-y-1 font-mono text-xs text-gold" aria-label="Avisos">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      {errors.length > 0 ? (
        <ul className="mt-3 space-y-1 font-mono text-xs text-destructive" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
