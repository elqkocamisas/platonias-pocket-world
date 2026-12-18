import { describe, expect, it } from "vitest";

import { validateTaskData } from "@/lib/llm/schemas";
import { readLlmSchemaStatus } from "@/lib/llm/schema.server";

function supabaseWith(result: { data?: unknown; error?: { message: string } | null }) {
  return { rpc: async () => result } as never;
}

describe("estado del esquema LLM", () => {
  it("marca listo cuando tablas, función y políticas están presentes", async () => {
    const status = await readLlmSchemaStatus(
      supabaseWith({
        data: [
          {
            consent_table: true,
            usage_table: true,
            quota_function: true,
            select_policies: true,
            delete_policies: true,
          },
        ],
        error: null,
      }),
    );
    expect(status).toEqual({ ready: true, missing: [] });
  });

  it("enumera lo que falta y no lanza si la función no existe", async () => {
    const missing = await readLlmSchemaStatus(
      supabaseWith({
        data: [
          {
            consent_table: true,
            usage_table: false,
            quota_function: false,
            select_policies: true,
            delete_policies: false,
          },
        ],
        error: null,
      }),
    );
    expect(missing.ready).toBe(false);
    expect(missing.missing).toContain("tabla llm_daily_usage");
    expect(missing.missing).toContain("función consume_llm_quota");
    expect(missing.missing).toContain("políticas de borrado propias");

    const noRpc = await readLlmSchemaStatus(
      supabaseWith({ data: null, error: { message: "missing" } }),
    );
    expect(noRpc).toEqual({ ready: false, missing: ["función llm_schema_status"] });
  });
});

describe("validación del resumen de podcast", () => {
  it("acepta un resumen completo", () => {
    const result = validateTaskData("dialogue-summary", {
      title: "Miedo y obediencia",
      summary: "Un diálogo sobre el miedo y la autoridad.",
      takeaways: ["El miedo organiza la conducta.", "La autoridad necesita obediencia."],
      question: "¿Qué obedeces por miedo?",
    });
    expect(result.ok).toBe(true);
  });

  it("rechaza ideas clave vacías", () => {
    const result = validateTaskData("dialogue-summary", {
      title: "Miedo y obediencia",
      summary: "Un diálogo sobre el miedo y la autoridad.",
      takeaways: [],
      question: "¿Qué obedeces por miedo?",
    });
    expect(result.ok).toBe(false);
  });
});
