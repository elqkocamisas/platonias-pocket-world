import { describe, expect, it } from "vitest";

import { accessStage } from "@/lib/access-stage";
import { isPublicRoute } from "@/lib/public-routes";

const base = {
  authLoading: false,
  hasSession: true,
  platformLoading: false,
  canBypassEnrollment: false,
  academyReady: true,
  hasEnrollment: false,
};

describe("accessStage", () => {
  it("espera a que termine la comprobación de sesión", () => {
    expect(accessStage({ ...base, authLoading: true })).toBe("loading");
  });

  it("pide cuenta cuando no hay sesión", () => {
    expect(accessStage({ ...base, hasSession: false })).toBe("guest");
  });

  it("espera el rol antes de decidir", () => {
    expect(accessStage({ ...base, platformLoading: true })).toBe("loading");
  });

  it("deja pasar al personal sin inscripción", () => {
    expect(accessStage({ ...base, canBypassEnrollment: true })).toBe("allow");
  });

  it("espera la academia antes de pedir inscripción", () => {
    expect(accessStage({ ...base, academyReady: false })).toBe("loading");
  });

  it("pide elegir una posibilidad cuando no hay inscripción", () => {
    expect(accessStage(base)).toBe("enroll");
  });

  it("deja pasar cuando ya hay una inscripción", () => {
    expect(accessStage({ ...base, hasEnrollment: true })).toBe("allow");
  });
});

describe("rutas públicas", () => {
  it("mantiene el portal PaaS y el instalador fuera del filtro de estudio", () => {
    expect(isPublicRoute("/paas")).toBe(true);
    expect(isPublicRoute("/instalar")).toBe(true);
    expect(isPublicRoute("/admin")).toBe(false);
  });
});
