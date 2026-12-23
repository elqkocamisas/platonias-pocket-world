import { Link } from "@tanstack/react-router";

import { useLlmConsent, useLlmHealth, useLlmSession, useOnlineStatus } from "@/lib/llm/hooks";

type EngineBadgeProps = {
  documentId?: string | null;
};

export function EngineBadge({ documentId }: EngineBadgeProps) {
  const online = useOnlineStatus();
  const { session, loading: authLoading } = useLlmSession();
  const health = useLlmHealth();
  const consent = useLlmConsent(documentId);

  if (authLoading || health.isLoading || consent.isLoading) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 font-mono text-[11px] text-muted-foreground"
        role="status"
      >
        Comprobando cómo responder…
      </div>
    );
  }

  let semantic = false;
  let label = "En tu dispositivo";
  let reason = "No hay una fuente activa.";
  let action: { label: string; to: string; search?: { redirect: string } } | null = null;

  if (!online) {
    reason = "Sin conexión: todo se queda en tu dispositivo.";
  } else if (!session) {
    reason = "Inicia sesión para usar la IA.";
    action = { label: "Iniciar sesión", to: "/auth", search: { redirect: "/dialogues" } };
  } else if (health.isError) {
    reason = "No pudimos comprobar la conexión. Puedes seguir en tu dispositivo.";
    action = { label: "Revisar ajustes", to: "/account" };
  } else if (!health.data?.providerConfigured) {
    reason = "La IA no está disponible ahora.";
    action = { label: "Revisar ajustes", to: "/account" };
  } else if (!documentId) {
    reason = "Selecciona una fuente para usar la IA.";
  } else if (consent.isError) {
    reason = "No pudimos comprobar tu permiso. Puedes seguir en tu dispositivo.";
    action = { label: "Revisar permisos", to: "/account" };
  } else if (!consent.data) {
    reason = "Falta tu permiso para esta fuente.";
    action = { label: "Permitir IA en esta fuente", to: "/account" };
  } else {
    semantic = true;
    label = "Con IA";
    reason = "Fuente autorizada y lista.";
  }

  return (
    <div
      className={`inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border px-3 py-1 font-mono text-[11px] ${
        semantic
          ? "border-gold/40 bg-gold/10 text-gold"
          : "border-line bg-surface text-muted-foreground"
      }`}
      role="status"
      aria-live="polite"
    >
      <span className="font-medium">{label}</span>
      <span className="text-muted-foreground">· {reason}</span>
      {action ? (
        <Link
          to={action.to}
          {...(action.search ? { search: action.search } : {})}
          className="text-gold underline underline-offset-2"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
