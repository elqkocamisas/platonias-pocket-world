import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { WORKSPACE_TABS } from "@/components/site-shell";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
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

  it("registra la ruta de diálogos", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/dialogues").at(-1)?.routeId).toBe("/dialogues");
  });

  it("registra la ruta de podcast", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/podcast").at(-1)?.routeId).toBe("/podcast");
  });

  it("expone Fuentes, Diálogos y Podcast en la navegación", () => {
    expect(WORKSPACE_TABS.map((tab) => tab.to)).toEqual(["/sources", "/dialogues", "/podcast"]);
    expect(WORKSPACE_TABS.map((tab) => tab.to)).not.toContain("/map");
  });
});
