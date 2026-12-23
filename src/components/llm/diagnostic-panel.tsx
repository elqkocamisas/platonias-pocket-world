import { useLlmHealth, useLlmSession, useOnlineStatus } from "@/lib/llm/hooks";
import { ConsentPanel } from "./consent-panel";
import type { RagDocument } from "@/lib/rag";

type DiagnosticPanelProps = {
  documents: readonly RagDocument[];
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/60 py-2 last:border-0">
      <dt className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-right font-serif text-sm text-foreground">{value}</dd>
    </div>
  );
}

export function DiagnosticPanel({ documents }: DiagnosticPanelProps) {
  const online = useOnlineStatus();
  const { session } = useLlmSession();
  const health = useLlmHealth();

  const server = health.isLoading
    ? "Comprobando…"
    : health.isError
      ? "No disponible"
      : (health.data?.serverVersion ?? "No disponible");
  const provider = health.isLoading
    ? "Comprobando…"
    : health.isError
      ? "No disponible"
      : health.data?.providerConfigured
        ? `Disponible (${health.data.modelCount} modelo${health.data.modelCount === 1 ? "" : "s"})`
        : "No disponible";
  const schema = health.isLoading
    ? "Comprobando…"
    : health.isError
      ? "No disponible"
      : health.data?.schemaReady
        ? "Listo"
        : `Pendiente: ${health.data?.schemaMissing.join(", ") || "datos por preparar"}`;

  return (
    <section
      className="mt-8 rounded-xl border border-line bg-surface p-5"
      aria-labelledby="llm-diagnostics-title"
    >
      <h2 id="llm-diagnostics-title" className="font-serif text-2xl text-foreground">
        Conexión con la IA
      </h2>
      <p className="mt-2 font-serif text-sm leading-relaxed text-muted-foreground">
        Estado de la conexión. Ninguna clave se muestra en el navegador. Si algo falla, puedes
        seguir estudiando en tu dispositivo.
      </p>

      <dl className="mt-4">
        <Row label="Conexión" value={online ? "En línea" : "Sin conexión"} />
        <Row label="Sesión" value={session ? "Iniciada" : "Sin sesión"} />
        <Row label="Servidor" value={server} />
        <Row label="Servicio de IA" value={provider} />
        <Row label="Preparación" value={schema} />
        <Row
          label="Límite diario"
          value={
            health.data
              ? `${health.data.dailyRequestLimit} consultas · ${health.data.dailyCharLimit.toLocaleString("es")} caracteres`
              : "No disponible"
          }
        />
      </dl>

      {health.isError ? (
        <p className="mt-3 font-mono text-[11px] text-muted-foreground" role="status">
          No pudimos consultar el servidor. Puedes seguir en tu dispositivo.
        </p>
      ) : null}

      <div className="mt-6 border-t border-line pt-5">
        <ConsentPanel documents={documents} />
      </div>
    </section>
  );
}
