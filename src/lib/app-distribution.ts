export const APP_RELEASE_URL =
  "https://github.com/elqkocamisas/platonias-pocket-world/releases/latest";

export const APP_INSTALL_PATH = "/instalar";

export function appInstallUrl(origin: string): string {
  return `${origin.replace(/\/$/, "")}${APP_INSTALL_PATH}`;
}
