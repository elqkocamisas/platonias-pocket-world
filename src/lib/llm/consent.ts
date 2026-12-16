import { CONSENT_VERSION } from "./types";

export const CONSENT_COPY = {
  version: CONSENT_VERSION,
  title: "Enviar este documento a la IA semántica",
  summary:
    "Si lo autorizas, Lagrange enviará el texto del documento seleccionado y tus respuestas al proveedor configurado, a través del servidor de Lagrange. No se envían otros documentos ni tus datos de cuenta.",
  warning:
    "Algunos planes gratuitos de proveedores de IA pueden usar el contenido enviado para mejorar sus productos. Si no quieres asumir ese riesgo, deja este documento en modo local.",
  revoke:
    "Puedes revocar el consentimiento en cualquier momento desde Mi cuenta. Al revocarlo, ese documento deja de enviarse a la IA.",
} as const;
