import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { WORKSPACE_TABS } from "@/components/site-shell";
import { ADMIN_TAB, WORKSPACE_SECONDARY, navigationForRole } from "@/components/workspace-nav";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("registra el portal público de la PaaS", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/paas").at(-1)?.routeId).toBe("/paas");
  });

  it("registra la ruta protegida /admin/evals", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/admin/evals");

    expect(matches.at(-1)?.routeId).toBe("/_authenticated/admin/evals");
  });

  it("registra los borradores legales", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/privacidad").at(-1)?.routeId).toBe("/privacidad");
    expect(router.matchRoutes("/terminos").at(-1)?.routeId).toBe("/terminos");
  });

  it("conserva las rutas originales de la PWA", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of ["/clasico", "/map", "/lab", "/study", "/progress", "/semantics"]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
    }
  });

  it("conserva /inicio como redirección al inicio minimalista", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/inicio").at(-1)?.routeId).toBe("/inicio");
  });

  it("registra la PWA clásica", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/clasico").at(-1)?.routeId).toBe("/clasico");
  });

  it("registra la ruta de diálogos", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/dialogues").at(-1)?.routeId).toBe("/dialogues");
  });

  it("registra la ruta de podcast", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/podcast").at(-1)?.routeId).toBe("/podcast");
  });

  it("registra la ruta protegida de cuenta", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/account").at(-1)?.routeId).toBe("/_authenticated/account");
  });

  it("registra el catálogo y el flujo de la academia", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/academia").at(-1)?.routeId).toBe("/_authenticated/academia/");
    expect(router.matchRoutes("/academia/miedo").at(-1)?.routeId).toBe(
      "/_authenticated/academia/$courseId/",
    );
    expect(router.matchRoutes("/academia/miedo/nombrar").at(-1)?.routeId).toBe(
      "/_authenticated/academia/$courseId/$lessonId",
    );
    expect(router.matchRoutes("/academia/progreso").at(-1)?.routeId).toBe(
      "/_authenticated/academia/progreso",
    );
    expect(router.matchRoutes("/academia/certificado/miedo").at(-1)?.routeId).toBe(
      "/_authenticated/academia/certificado/$courseId",
    );
  });

  it("registra el flujo de aprendizaje del alumno", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/aprender").at(-1)?.routeId).toBe("/aprender/");
    for (const path of [
      "/aprender/estudio",
      "/aprender/examen",
      "/aprender/repaso",
      "/aprender/progreso",
    ]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
    }
  });

  it("expone las cuatro entradas principales de la app", () => {
    expect(WORKSPACE_TABS.map((tab) => tab.to)).toEqual([
      "/",
      "/sources",
      "/aprender",
      "/academia",
    ]);
    expect(WORKSPACE_TABS.map((tab) => tab.to)).not.toContain("/map");
    expect(WORKSPACE_TABS.map((tab) => tab.to)).not.toContain("/podcast");
    expect(WORKSPACE_TABS.map((tab) => tab.to)).not.toContain("/semantics");
  });

  it("mantiene la gestión separada de la navegación normal", () => {
    const student = navigationForRole({ isAdmin: false, role: "student" });
    const admin = navigationForRole({ isAdmin: true, role: "admin" });

    expect(student.map((tab) => tab.to)).not.toContain("/admin");
    expect(admin.map((tab) => tab.to)).not.toContain("/admin");
    expect(ADMIN_TAB.to).toBe("/admin");
    expect(WORKSPACE_SECONDARY.map((tab) => tab.to)).toEqual([
      "/dialogues",
      "/semantics",
      "/podcast",
    ]);
  });
});
