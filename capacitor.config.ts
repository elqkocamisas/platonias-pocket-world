import type { CapacitorConfig } from "@capacitor/cli";

// The APK is a native shell around the deployed PWA. Keeping the remote URL as
// the WebView origin means the app uses the same SSR, Supabase and Oracle
// backend as the web build, instead of a second copy of the logic.
const DEFAULT_SERVER_URL = "https://platonias-pocket-world.lovable.app";
const serverUrl = (process.env["CAPACITOR_SERVER_URL"] || DEFAULT_SERVER_URL).replace(/\/+$/, "");
const isLocal = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: "com.platonias.lagrange",
  appName: "Sistema Lagrange",
  webDir: ".output/public",
  server: {
    url: serverUrl,
    cleartext: isLocal,
    androidScheme: isLocal ? "http" : "https",
    errorPath: "offline.html",
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#121218",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#121218",
      overlaysWebView: false,
    },
  },
};

export default config;
