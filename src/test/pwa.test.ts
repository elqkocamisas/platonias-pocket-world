import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const PUBLIC = path.resolve(process.cwd(), "public");

// La app se instala desde el navegador: sin manifiesto válido no hay icono en iPhone ni Android.
describe("Instalable desde el navegador", () => {
  const manifest = JSON.parse(readFileSync(path.join(PUBLIC, "manifest.webmanifest"), "utf8")) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };

  it("se abre a pantalla completa desde la raíz", () => {
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
  });

  it("declara iconos normales y maskable para Android", () => {
    const normales = manifest.icons.filter((i) => (i.purpose ?? "any") === "any");
    const maskables = manifest.icons.filter((i) => i.purpose === "maskable");

    expect(normales.map((i) => i.sizes).sort()).toEqual(["192x192", "512x512"]);
    expect(maskables).toHaveLength(1);
  });

  it("servidor los iconos que declara el manifiesto", () => {
    for (const icono of manifest.icons) {
      const archivo = path.join(PUBLIC, icono.src.replace(/^\//, ""));
      expect(readFileSync(archivo).subarray(0, 4).toString("hex")).toBe("89504e47");
    }
  });

  it("retira el antiguo caché sin guardar páginas privadas", () => {
    expect(readFileSync(path.join(PUBLIC, "offline.html"), "utf8")).toContain("No hay conexión");
    const worker = readFileSync(path.join(PUBLIC, "sw.js"), "utf8");
    expect(worker).toContain('key === "lagrange-v1"');
    expect(worker).toContain("self.registration.unregister()");
    expect(worker).not.toContain('addEventListener("fetch"');
    expect(readFileSync(path.join(process.cwd(), "src/lib/pwa.ts"), "utf8")).not.toContain(
      "serviceWorker.register(",
    );
  });
});
