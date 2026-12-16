import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migrationsDir = join(process.cwd(), "supabase", "migrations");

function migrationSql(): string {
  const file = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .find((name) => name.includes("llm_gateway"));
  expect(file).toBeDefined();
  return readFileSync(join(migrationsDir, file!), "utf8");
}

describe("migración LLM aditiva", () => {
  it("solo crea objetos nuevos y no elimina ni altera tablas previas", () => {
    const sql = migrationSql();
    expect(sql).not.toMatch(/\bdrop\b/i);

    const altered = [...sql.matchAll(/alter\s+table\s+([a-z0-9_.]+)/gi)].map((match) =>
      match[1]?.toLowerCase(),
    );
    expect(altered.length).toBeGreaterThan(0);
    expect(altered.every((name) => name?.startsWith("public.llm_"))).toBe(true);

    expect(sql).toMatch(/create table if not exists public\.llm_document_consent/i);
    expect(sql).toMatch(/create table if not exists public\.llm_daily_usage/i);
  });

  it("habilita RLS y crea las políticas de lectura y borrado propias", () => {
    const sql = migrationSql();
    expect(sql.match(/enable row level security/gi)).toHaveLength(2);
    expect(sql).toMatch(/llm_document_consent_select_own/);
    expect(sql).toMatch(/llm_daily_usage_select_own/);
    expect(sql).toMatch(/llm_document_consent_delete_own/);
    expect(sql).toMatch(/llm_daily_usage_delete_own/);
  });
});
