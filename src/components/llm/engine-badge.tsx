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
        Comprobando motor…
      </div>
    );
  }

  let semantic = false;
  let label = "Modo local";
  let reason = "No hay un documento activo.";
  let action: { label: string; to: string; search?: { redirect: string } } | null = null;

  if (!online) {
    reason = "Sin conexión: todo se queda en tu dispositivo.";
  } else if (!session) {
    reason = "Inicia sesión para poder autorizar la IA semántica.";
    action = { label: "Iniciar sesión", to: "/auth", search: { redirect: "/dialogues" } };
  } else if (health.isError) {
    reason = "No se pudo comprobar el servidor; el motor local sigue disponible.";
    action = { label: "Ver diagnóstico", to: "/account" };
  } else if (!health.data?.providerConfigured) {
    reason = "El proveedor de IA no está configurado en el servidor.";
    action = { label: "Ver diagnóstico", to: "/account" };
  } else if (!documentId) {
    reason = "Selecciona un documento para poder autorizarlo.";
  } else if (consent.isError) {
    reason = "No se pudo verificar el consentimiento; el motor local sigue disponible.";
    action = { label: "Gestionar consentimiento", to: "/account" };
  } else if (!consent.data) {
    reason = "Falta tu consentimiento para este documento.";
    action = { label: "Autorizar documento", to: "/account" };
  } else {
    semantic = true;
    label = "IA semántica";
    reason = "Documento autorizado y proveedor disponible.";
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
