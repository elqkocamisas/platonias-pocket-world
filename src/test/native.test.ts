import { afterEach, describe, expect, it } from "vitest";

import { isNativeShell, nativePlatform } from "@/lib/native";

function setCapacitor(value: unknown) {
  Object.defineProperty(window, "Capacitor", {
    configurable: true,
    value,
  });
}

afterEach(() => {
  Reflect.deleteProperty(window, "Capacitor");
});

describe("shell nativo de Capacitor", () => {
  it("no se activa en el navegador", () => {
    expect(isNativeShell()).toBe(false);
    expect(nativePlatform()).toBeNull();
  });

  it("detecta la app Android y su plataforma", () => {
    setCapacitor({ isNativePlatform: () => true, getPlatform: () => "android" });

    expect(isNativeShell()).toBe(true);
    expect(nativePlatform()).toBe("android");
  });
});
