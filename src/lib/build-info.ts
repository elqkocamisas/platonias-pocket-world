const env = import.meta.env as Record<string, string | undefined>;

export const BUILD_INFO = {
  version: env["VITE_BUILD_VERSION"]?.trim() || "dev",
  commit: env["VITE_BUILD_COMMIT"]?.trim() || "desconocido",
} as const;
