import { useCallback, useEffect, useState } from "react";

import { isNativeShell } from "./native";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export function registerServiceWorker() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  // Instalación por manifiesto. No guardar HTML privado ni registrar cachés
  // de navegación en desarrollo, previsualizaciones o en el cliente nativo.
  void navigator.serviceWorker
    .getRegistrations()
    .then(async (registrations) => {
      await Promise.allSettled(
        registrations
          .filter((registration) => {
            const worker = registration.active ?? registration.waiting ?? registration.installing;
            return worker && new URL(worker.scriptURL).pathname === "/sw.js";
          })
          .map((registration) => registration.unregister()),
      );
      const keys = await caches.keys();
      await Promise.allSettled(
        keys.filter((key) => key === "lagrange-v1").map((key) => caches.delete(key)),
      );
    })
    .catch(() => {
      /* La instalación por manifiesto no depende de esta limpieza. */
    });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return standalone || iosStandalone === true;
}

export type Platform = "ios" | "android" | "other";

export function detectPlatform(): Platform {
  if (typeof window === "undefined") return "other";
  const ua = window.navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

export function useInstallPrompt() {
  const [available, setAvailable] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone() || isNativeShell());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPromptEvent;
      setAvailable(true);
    };

    const onInstalled = () => {
      deferredPrompt = null;
      setAvailable(false);
      setInstalled(true);
    };

    const onDisplayMode = (event: MediaQueryListEvent) =>
      setInstalled(event.matches || isNativeShell());

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    const media = window.matchMedia("(display-mode: standalone)");
    media.addEventListener("change", onDisplayMode);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      media.removeEventListener("change", onDisplayMode);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return "dismissed" as const;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      deferredPrompt = null;
      setAvailable(false);
    }
    return outcome;
  }, []);

  return { canInstall: available && !installed, installed, platform, install };
}
