import type { PlatformRole } from "./platform/types";

export const MASTER_EMAIL = "sampayo@gmail.com";

export type AppRole = "master" | "admin" | "tutor" | "student" | "guest";

export function isMasterEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === MASTER_EMAIL;
}

export function resolveAppRole(input: {
  email?: string | null;
  isAdmin?: boolean;
  platformRole?: PlatformRole | null;
  hasSession?: boolean;
}): AppRole {
  if (input.hasSession === false) return "guest";
  if (isMasterEmail(input.email)) return "master";
  if (input.isAdmin || input.platformRole === "admin") return "admin";
  if (input.platformRole === "tutor") return "tutor";
  return "student";
}

export function roleLabel(role: AppRole): string {
  switch (role) {
    case "master":
      return "Cuenta Maestra";
    case "admin":
      return "Administrador";
    case "tutor":
      return "Tutor";
    case "student":
      return "Alumno";
    case "guest":
      return "Invitado";
  }
}

export function roleDescription(role: AppRole): string {
  switch (role) {
    case "master":
      return "Control total de la plataforma, los centros y la auditoría.";
    case "admin":
      return "Gestión de centros, contenido y revisión de fuentes.";
    case "tutor":
      return "Acompañamiento y seguimiento del progreso de tus tutorados.";
    case "student":
      return "Estudio guiado con fuentes, academia, repaso y certificado.";
    case "guest":
      return "Acceso, instalación y descarga de la app.";
  }
}
