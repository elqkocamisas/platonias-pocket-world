import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === "test" || name === "node_modules") continue;
      files.push(...sourceFiles(path));
    } else if (/\.(ts|tsx|js|jsx)$/.test(name)) {
      files.push(path);
    }
  }
  return files;
}

describe("secretos de la pasarela", () => {
  it("solo provider.server.ts lee LLM_API_KEY", () => {
    const allowed = join(root, "src", "lib", "llm", "provider.server.ts");
    const offenders = sourceFiles(join(root, "src"))
      .filter((path) => path !== allowed && readFileSync(path, "utf8").includes("LLM_API_KEY"))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  });

  it("no hay claves de proveedor con prefijo público en el código", () => {
    const offenders = sourceFiles(join(root, "src"))
      .filter((path) => /VITE_[A-Z0-9_]*API_KEY/.test(readFileSync(path, "utf8")))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  });
});
