export const APP_RELEASE_URL =
  "https://github.com/elqkocamisas/platonias-pocket-world/releases/latest";

export const WINDOWS_RELEASE_URL =
  "https://github.com/elqkocamisas/platonias-pocket-world/releases/download/v2.0.0/Lagrange.Academia-2.0.0-setup.exe";

export const WINDOWS_PORTABLE_URL =
  "https://github.com/elqkocamisas/platonias-pocket-world/releases/download/v2.0.0/Lagrange.Academia-2.0.0-portable.exe";

export const APP_INSTALL_PATH = "/instalar";

export function appInstallUrl(origin: string): string {
  return `${origin.replace(/\/$/, "")}${APP_INSTALL_PATH}`;
}
