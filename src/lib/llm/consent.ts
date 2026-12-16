import { PUBLIC_LLM_PROVIDER } from "./public-config";
import { CONSENT_VERSION } from "./types";

export const CONSENT_COPY = {
  version: CONSENT_VERSION,
  title: "Enviar este documento a la IA semántica",
  providerName: PUBLIC_LLM_PROVIDER.name,
  providerPolicyUrl: PUBLIC_LLM_PROVIDER.policyUrl,
  summary: `Si lo autorizas, Lagrange enviará el texto del documento seleccionado y tus respuestas a ${PUBLIC_LLM_PROVIDER.name}, a través del servidor de Lagrange. No se envían otros documentos ni tus datos de cuenta.`,
  warning:
    "Algunos planes gratuitos de proveedores de IA pueden usar el contenido enviado para mejorar sus productos. Si no quieres asumir ese riesgo, deja este documento en modo local.",
  revoke:
    "Puedes revocar el consentimiento en cualquier momento desde Mi cuenta. Al revocarlo, ese documento deja de enviarse a la IA.",
} as const;
