type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

function bridge(): CapacitorBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
}

export function isNativeShell(): boolean {
  return bridge()?.isNativePlatform?.() === true;
}

export function nativePlatform(): string | null {
  if (!isNativeShell()) return null;
  return bridge()?.getPlatform?.() ?? "android";
}

/**
 * Configures the Android shell once React is mounted. The plugins are imported
 * dynamically so the browser bundle never evaluates native-only code.
 */
export async function configureNativeShell(): Promise<() => void> {
  if (!isNativeShell()) return () => {};

  const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
    import("@capacitor/status-bar"),
    import("@capacitor/splash-screen"),
    import("@capacitor/app"),
  ]);

  await Promise.allSettled([
    StatusBar.setStyle({ style: Style.Dark }),
    StatusBar.setBackgroundColor({ color: "#121218" }),
    SplashScreen.hide(),
  ]);

  const backListener = await App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      void App.exitApp();
    }
  });

  return () => {
    void backListener.remove();
  };
}
