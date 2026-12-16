import { describe, expect, it } from "vitest";

import { deleteDocumentConsentRow, deleteUserLlmData } from "@/lib/llm/user-data.server";

function fakeSupabase(calls: string[]) {
  const chain: {
    eq: (column: string, value: string) => unknown;
    then: (resolve: (value: { error: null }) => void, reject: (reason: unknown) => void) => void;
  } = {
    eq: (column, value) => {
      calls.push(`${column}=${value}`);
      return chain;
    },
    then: (resolve, reject) => {
      Promise.resolve({ error: null }).then(resolve, reject);
    },
  };
  return {
    from: (table: string) => ({
      delete: () => {
        calls.push(`delete:${table}`);
        return chain;
      },
    }),
  };
}

describe("borrado de datos LLM", () => {
  it("borra el consentimiento de un documento", async () => {
    const calls: string[] = [];
    await deleteDocumentConsentRow(fakeSupabase(calls) as never, {
      userId: "user-1",
      documentId: "doc-1",
    });
    expect(calls).toEqual(["delete:llm_document_consent", "user_id=user-1", "document_id=doc-1"]);
  });

  it("borra consentimientos y cuota del usuario", async () => {
    const calls: string[] = [];
    await deleteUserLlmData(fakeSupabase(calls) as never, "user-1");
    expect(calls).toEqual([
      "delete:llm_document_consent",
      "user_id=user-1",
      "delete:llm_daily_usage",
      "user_id=user-1",
    ]);
  });
});
