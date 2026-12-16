import { describe, expect, it } from "vitest";

import { deleteDocumentConsentRow, deleteUserLlmData } from "@/lib/llm/user-data.server";

type Rows = Array<{ user_id?: string }>;

function fakeSupabase(
  calls: string[],
  rows: Record<string, Rows> = {},
  errors: Record<string, { message: string }> = {},
) {
  let table = "";
  let mode: "delete" | "select" = "select";

  const chain = {
    eq(column: string, value: string) {
      calls.push(`${column}=${value}`);
      return chain;
    },
    select(columns: string) {
      calls.push(`select:${columns}`);
      return chain;
    },
    limit(value: number) {
      calls.push(`limit:${value}`);
      return chain;
    },
    then(
      resolve: (value: { data: Rows; error: { message: string } | null }) => void,
      reject: (reason: unknown) => void,
    ) {
      Promise.resolve({
        data: rows[`${table}:${mode}`] ?? [],
        error: errors[`${table}:${mode}`] ?? null,
      }).then(resolve, reject);
    },
  };

  return {
    from(name: string) {
      table = name;
      return {
        delete: () => {
          mode = "delete";
          calls.push(`delete:${name}`);
          return chain;
        },
        select: (columns: string) => {
          mode = "select";
          calls.push(`select:${name}`);
          return chain;
        },
      };
    },
  };
}

describe("borrado de datos LLM", () => {
  it("borra el consentimiento de un documento", async () => {
    const calls: string[] = [];
    await deleteDocumentConsentRow(
      fakeSupabase(calls, { "llm_document_consent:delete": [{ user_id: "user-1" }] }) as never,
      {
        userId: "user-1",
        documentId: "doc-1",
      },
    );
    expect(calls).toEqual([
      "delete:llm_document_consent",
      "user_id=user-1",
      "document_id=doc-1",
      "select:user_id",
    ]);
  });

  it("borra consentimientos y cuota del usuario", async () => {
    const calls: string[] = [];
    await deleteUserLlmData(
      fakeSupabase(calls, {
        "llm_document_consent:delete": [{ user_id: "user-1" }],
        "llm_daily_usage:delete": [{ user_id: "user-1" }],
      }) as never,
      "user-1",
    );
    expect(calls).toEqual([
      "delete:llm_document_consent",
      "user_id=user-1",
      "select:user_id",
      "delete:llm_daily_usage",
      "user_id=user-1",
      "select:user_id",
    ]);
  });

  it("falla de forma visible si RLS bloquea el borrado y permite reintentar", async () => {
    const blockedCalls: string[] = [];
    const blocked = fakeSupabase(blockedCalls, {
      "llm_document_consent:delete": [],
      "llm_document_consent:select": [{ user_id: "user-1" }],
    });

    await expect(deleteUserLlmData(blocked as never, "user-1")).rejects.toThrow(
      "Permisos insuficientes",
    );
    expect(blockedCalls).toContain("select:llm_document_consent");
    expect(blockedCalls).not.toContain("delete:llm_daily_usage");

    const retryCalls: string[] = [];
    await expect(
      deleteUserLlmData(
        fakeSupabase(retryCalls, {
          "llm_document_consent:delete": [{ user_id: "user-1" }],
          "llm_daily_usage:delete": [{ user_id: "user-1" }],
        }) as never,
        "user-1",
      ),
    ).resolves.toBeUndefined();
    expect(retryCalls).toContain("delete:llm_daily_usage");
  });

  it("falla si la consulta de comprobación tampoco es legible", async () => {
    const calls: string[] = [];
    await expect(
      deleteDocumentConsentRow(
        fakeSupabase(
          calls,
          { "llm_document_consent:delete": [] },
          { "llm_document_consent:select": { message: "RLS" } },
        ) as never,
        { userId: "user-1", documentId: "doc-1" },
      ),
    ).rejects.toThrow("No se pudo borrar el consentimiento");
  });
});
