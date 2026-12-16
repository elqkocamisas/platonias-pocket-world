import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { EVAL_CASES, EVAL_DOCUMENTS } from "../src/lib/evals/catalog";
import { runEvals } from "../src/lib/evals/runner";
import { callProvider, providerStatus } from "../src/lib/llm/provider.server";

async function main(): Promise<void> {
  if (!providerStatus().configured) {
    console.error("Faltan LLM_API_KEY, LLM_BASE_URL y LLM_MODEL (o LLM_MODELS) en el servidor.");
    process.exitCode = 1;
    return;
  }

  const result = await runEvals({
    provider: { complete: callProvider },
    documents: EVAL_DOCUMENTS,
    cases: EVAL_CASES,
    providerLabel: process.env["LLM_MODEL"] ?? "proveedor-real",
  });

  const directory = join(process.cwd(), "docs", "evals");
  mkdirSync(directory, { recursive: true });
  const date = new Date().toISOString().slice(0, 10);
  const path = join(directory, `resultados-${date}.json`);
  writeFileSync(path, `${JSON.stringify(result, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        path,
        total: result.total,
        concordance: result.concordance,
        inventedCitations: result.inventedCitations,
        correctParaphrasesAccepted: result.correctParaphrasesAccepted,
        passed: result.passed,
      },
      null,
      2,
    ),
  );
  if (!result.passed) process.exitCode = 1;
}

await main();
