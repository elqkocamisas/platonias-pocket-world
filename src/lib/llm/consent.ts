import { PUBLIC_LLM_PROVIDER } from "./public-config";
import { CONSENT_VERSION } from "./types";

export const CONSENT_COPY = {
  version: CONSENT_VERSION,
  title: "Permitir que la IA use esta fuente",
  providerName: PUBLIC_LLM_PROVIDER.name,
  providerPolicyUrl: PUBLIC_LLM_PROVIDER.policyUrl,
  summary: `Si lo permites, Lagrange enviará el texto de esta fuente y tus respuestas a ${PUBLIC_LLM_PROVIDER.name}, a través de nuestro servidor. No se envían otras fuentes ni tus datos de cuenta.`,
  warning:
    "Algunos servicios de IA gratuitos pueden usar el contenido enviado para mejorar sus productos. Si no quieres asumir ese riesgo, deja esta fuente solo en tu dispositivo.",
  revoke:
    "Puedes quitar el permiso cuando quieras desde Mi espacio. Al quitarlo, esta fuente dejará de enviarse a la IA.",
} as const;
