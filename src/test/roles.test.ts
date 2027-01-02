import { describe, expect, it } from "vitest";

import { isMasterEmail, resolveAppRole, roleLabel } from "@/lib/roles";

describe("roles", () => {
  it("reconoce la cuenta maestra por correo", () => {
    expect(isMasterEmail("sampayo@gmail.com")).toBe(true);
    expect(isMasterEmail("  SAMPAYO@gmail.com ")).toBe(true);
    expect(isMasterEmail("otra@gmail.com")).toBe(false);
  });

  it("da prioridad a la cuenta maestra sobre el resto de roles", () => {
    expect(
      resolveAppRole({
        email: "sampayo@gmail.com",
        isAdmin: false,
        platformRole: "student",
        hasSession: true,
      }),
    ).toBe("master");
  });

  it("distingue administrador, tutor, alumno e invitado", () => {
    expect(resolveAppRole({ isAdmin: true, hasSession: true })).toBe("admin");
    expect(resolveAppRole({ platformRole: "tutor", hasSession: true })).toBe("tutor");
    expect(resolveAppRole({ platformRole: "student", hasSession: true })).toBe("student");
    expect(resolveAppRole({ hasSession: false })).toBe("guest");
  });

  it("etiqueta cada rol para la interfaz", () => {
    expect(roleLabel("master")).toBe("Cuenta Maestra");
    expect(roleLabel("admin")).toBe("Administrador");
    expect(roleLabel("tutor")).toBe("Tutor");
    expect(roleLabel("student")).toBe("Alumno");
    expect(roleLabel("guest")).toBe("Invitado");
  });
});
