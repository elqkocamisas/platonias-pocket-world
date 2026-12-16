<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Reglas del proyecto

- La app se entrega como PWA instalable (manifiesto + service worker en `public/`), no como app nativa: el usuario quiere un icono en iPhone y Android sin pasar por las tiendas.
- El service worker solo se registra en build de producción, para que la caché no sirva código viejo en el servidor de desarrollo.

## Arquitectura RAG local

La mayéutica puede fundamentarse en los documentos que sube el usuario. Todo el circuito —extracción, fragmentación, índice, recuperación y composición— ocurre en el navegador. No hay embeddings, llamadas a modelos ni envío de archivos a ningún servidor.

- `src/lib/rag.ts` — núcleo puro: normalización, tokenizador en español (sin acentos, con palabras vacías), fragmentación con solapamiento, índice BM25, recuperación con expansión por prefijo y diversificación por documento, extracción de citas y composición de preguntas mayéuticas. Exporta `chunkText`, `buildIndex`, `retrieve`, `composeMaieutic`, `composeFromSource`, `corpusStats` y el tipo `RagDocument`.
- `src/lib/rag-files.ts` — extracción de PDF con `pdfjs-dist` (worker empaquetado por Vite, máximo 400 páginas), texto plano, Markdown, CSV, HTML (se limpian etiquetas y entidades) y JSON (solo valores de texto). Límite de 20 MB por archivo.
- `src/lib/rag-store.ts` — persistencia en IndexedDB `lagrange-corpus`, base v1 con almacén `documents` (clave `id`). Mantiene un respaldo en memoria si IndexedDB no está disponible. Exporta `useRagCorpus`, `useCorpusEnabled`, `MAX_DOCUMENTS` (12) y la clave de preferencia `lagrange-corpus-enabled`.
- `src/routes/sources.tsx` — página `/sources`: subida por arrastre o selector, lista del corpus con activación/eliminación, vaciado y probador de recuperación con relevancias y términos coincidentes.
- `src/components/source-uploader.tsx`, `corpus-list.tsx`, `corpus-probe.tsx` — piezas de esa página, reutilizadas en el Laboratorio.
- `src/routes/lab.tsx` — cada turno recupera pasajes de las fuentes activas, cita el documento y la frase textual, y permite desactivar la fundamentación para volver a las preguntas generales.
- `src/routes/index.tsx` — el Oráculo de inicio usa el mismo corpus y muestra el fundamento recuperado bajo la pregunta.

Un `RagDocument` guarda `id`, `name`, `kind`, `size`, `chars`, `addedAt`, `active` y `chunks[]`; cada fragmento conserva `id`, `docId`, `docName`, `index` y `text`. El índice se reconstruye en memoria con `useMemo` a partir de los documentos activos, de modo que activar o desactivar una fuente cambia la recuperación sin volver a procesar el archivo.

Como el corpus vive en IndexedDB, la primera renderización (incluido el SSR) no tiene fuentes: los hooks cargan el corpus después del montaje y la UI muestra un estado de carga. Los tests de `src/test/rag.test.ts` cubren tokenización, fragmentación, BM25, citas, composición y extracción de texto/HTML/JSON.
