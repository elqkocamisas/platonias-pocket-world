const env = import.meta.env as Record<string, string | undefined>;

export const PUBLIC_LLM_PROVIDER = {
  name: env["VITE_LLM_PROVIDER_NAME"]?.trim() || "IA integrada de Lovable",
  policyUrl: env["VITE_LLM_PROVIDER_POLICY_URL"]?.trim() || "https://lovable.dev/privacy",
} as const;
