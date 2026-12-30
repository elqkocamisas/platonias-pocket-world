import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type DragEvent } from "react";

import { usePlatform } from "@/lib/platform/use-platform";
import { usePlatformUploader } from "@/lib/platform/upload";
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
  const [platformMessage, setPlatformMessage] = useState<string | null>(null);
  const [platformBusy, setPlatformBusy] = useState(false);
  const platform = usePlatform();
  const queryClient = useQueryClient();
  const { uploadDocument } = usePlatformUploader();

  const processFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;

    setErrors([]);
    setWarnings([]);
    setLastAdded(null);
    setPlatformMessage(null);
    setPlatformBusy(false);

    try {
      const result = await corpus.addFiles(list);
      const nextWarnings = [...result.warnings];

      setErrors(result.errors);
      setWarnings(nextWarnings);
      if (result.added > 0) {
        setLastAdded(result.added === 1 ? "Listo." : `${formatNumber(result.added)} listas.`);
      }

      if (platform.ready && platform.tenant && result.documents.length > 0) {
        setPlatformBusy(true);
        for (const document of result.documents) {
          const file = list.find(
            (item) => item.name === document.name && item.size === document.size,
          );
          if (!file) continue;
          setPlatformMessage(`Enviando «${document.name}»…`);
          try {
            const uploaded = await uploadDocument(document, file);
            if (uploaded.error) {
              nextWarnings.push(`${document.name}: ${uploaded.error}`);
            } else {
              setPlatformMessage(
                uploaded.status === "pending_audit"
                  ? `«${document.name}» pendiente de revisión.`
                  : `«${document.name}» enviada.`,
              );
            }
          } catch (error) {
            nextWarnings.push(
              `${document.name}: ${error instanceof Error ? error.message : "error"}`,
            );
          }
        }
        await queryClient.invalidateQueries({
          queryKey: ["platform-sources", platform.tenant.id],
        });
        setWarnings([...nextWarnings]);
      }
    } catch {
      setErrors(["No se pudieron procesar los archivos. Inténtalo de nuevo."]);
    } finally {
      setPlatformBusy(false);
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
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border border-dashed text-center transition-colors ${
          dragging ? "border-gold bg-gold/10" : "border-gold/30 bg-surface hover:border-gold/60"
        } ${compact ? "p-4" : "p-6 sm:p-8"}`}
      >
        <UploadCloud className="mx-auto h-9 w-9 text-gold" aria-hidden="true" />
        <p className="mt-3 font-serif text-xl text-foreground">Subir fuente</p>
        <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {`${ACCEPTED_LABEL} · ${formatBytes(MAX_FILE_BYTES)} · máx. ${MAX_DOCUMENTS}`}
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
          onClick={(event) => {
            event.stopPropagation();
            inputRef.current?.click();
          }}
          disabled={corpus.upload !== null || platformBusy}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {corpus.upload ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {corpus.upload || platformBusy ? "Preparando…" : "Elegir"}
        </button>

        <p className="mt-3 font-mono text-[11px] text-muted-foreground" aria-live="polite">
          {corpus.upload
            ? `${corpus.upload.stage === "leyendo" ? "Leyendo" : "Preparando"} «${corpus.upload.name}»…`
            : (platformMessage ?? "")}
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
