import type { CapacitorConfig } from "@capacitor/cli";

// The private-academy APK loads the same hosted deployment, opening directly on
// /academia. Existing tools (sources, dialogues, podcast, classic PWA) remain
// reachable in the background from the app navigation.
const DEFAULT_SERVER_URL = "https://platonias-pocket-world.lovable.app/academia";
const configuredUrl = (process.env["CAPACITOR_SERVER_URL"] || DEFAULT_SERVER_URL).replace(
  /\/+$/,
  "",
);
const serverUrl = configuredUrl.endsWith("/academia") ? configuredUrl : `${configuredUrl}/academia`;
const isLocal = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: process.env["CAPACITOR_APP_ID"] || "com.platonias.lagrange",
  appName: process.env["CAPACITOR_APP_NAME"] || "Academia multidisciplinar",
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
      backgroundColor: "#f8f7f3",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#f8f7f3",
      overlaysWebView: false,
    },
  },
};

export default config;
