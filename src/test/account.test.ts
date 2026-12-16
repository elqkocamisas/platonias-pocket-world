import { describe, expect, it } from "vitest";
import { profileSchema } from "@/lib/account";

describe("Perfiles personales", () => {
  it("guarda nombre y preferencia de filosofía", () => {
    expect(
      profileSchema.parse({ display_name: " Alberto ", preferred_philosophy: "miedo" }),
    ).toEqual({ display_name: "Alberto", preferred_philosophy: "miedo" });
  });
  it("rechaza un nombre vacío", () => {
    expect(
      profileSchema.safeParse({ display_name: " ", preferred_philosophy: "miedo" }).success,
    ).toBe(false);
  });
  it("rechaza una preferencia con formato inválido", () => {
    expect(
      profileSchema.safeParse({
        display_name: "Alberto",
        preferred_philosophy: "Filosofía Inexistente",
      }).success,
    ).toBe(false);
  });
});
