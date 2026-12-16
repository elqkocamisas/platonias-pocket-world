import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
let commit = "sin-git";
try {
  commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
} catch {
  // El build sigue siendo válido fuera de un clon de git.
}

const result = spawnSync(
  process.execPath,
  [join(process.cwd(), "node_modules", "vite", "bin", "vite.js"), "build"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_BUILD_VERSION: String(packageJson.version ?? "0.0.0"),
      VITE_BUILD_COMMIT: commit,
    },
  },
);
process.exit(result.status ?? 1);
