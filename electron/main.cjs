const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  nativeTheme,
  session,
  shell,
} = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const APP_URL = process.env.LAGRANGE_APP_URL || "https://platonias-pocket-world.lovable.app/";
const APP_ORIGIN = new URL(APP_URL).origin;
const APP_NAME = "Lagrange Academia";
const CHROME_UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;
const OFFLINE_PAGE = path.join(__dirname, "offline.html");
const WINDOW_STATE_FILE = "window-state.json";
const TRUSTED_HOSTS = [
  "lovable.app",
  "lovable.dev",
  "oauth.lovable.app",
  "supabase.co",
  "google.com",
  "gstatic.com",
  "github.com",
];

let mainWindow = null;
let isShowingOffline = false;

app.userAgentFallback = CHROME_UA;
nativeTheme.themeSource = "light";

function windowStatePath() {
  return path.join(app.getPath("userData"), WINDOW_STATE_FILE);
}

function readWindowState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(windowStatePath(), "utf8"));
    return {
      width: Number.isFinite(parsed.width) ? Math.max(960, parsed.width) : 1280,
      height: Number.isFinite(parsed.height) ? Math.max(640, parsed.height) : 840,
      maximized: parsed.maximized === true,
    };
  } catch {
    return { width: 1280, height: 840, maximized: false };
  }
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const bounds = mainWindow.getBounds();
  try {
    fs.mkdirSync(path.dirname(windowStatePath()), { recursive: true });
    fs.writeFileSync(
      windowStatePath(),
      JSON.stringify({
        width: bounds.width,
        height: bounds.height,
        maximized: mainWindow.isMaximized(),
      }),
    );
  } catch {
    // El estado de la ventana es una comodidad, no un requisito de arranque.
  }
}

function hostMatches(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function isTrustedUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.origin === APP_ORIGIN) return true;
    if (url.protocol !== "https:") return false;
    return TRUSTED_HOSTS.some((domain) => hostMatches(url.hostname, domain));
  } catch {
    return false;
  }
}

function openExternal(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (!["https:", "http:", "mailto:"].includes(url.protocol)) return false;
    void shell.openExternal(url.toString()).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function isTrustedSender(event) {
  const url = event.senderFrame?.url ?? "";
  return url.startsWith("file://") || isTrustedUrl(url);
}

function showOffline() {
  if (!mainWindow || mainWindow.isDestroyed() || isShowingOffline) return;
  isShowingOffline = true;
  void mainWindow.loadFile(OFFLINE_PAGE).catch(() => {});
}

function loadApp() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  isShowingOffline = false;
  void mainWindow.loadURL(APP_URL).catch(() => {
    setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.webContents.getURL().startsWith(APP_ORIGIN)) return;
      showOffline();
    }, 600);
  });
}

function secureContents(contents) {
  contents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });

  contents.on("will-navigate", (event, url) => {
    if (isTrustedUrl(url)) return;
    event.preventDefault();
    openExternal(url);
  });

  contents.setWindowOpenHandler(({ url }) => {
    if (!isTrustedUrl(url)) {
      openExternal(url);
      return { action: "deny" };
    }

    return {
      action: "allow",
      overrideBrowserWindowOptions: {
        parent: mainWindow ?? undefined,
        autoHideMenuBar: true,
        backgroundColor: "#f7f5ef",
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
          webSecurity: true,
          spellcheck: true,
        },
      },
    };
  });

  contents.on("did-create-window", (child) => {
    secureContents(child.webContents);
    child.once("ready-to-show", () => child.show());
  });
}

function buildMenu() {
  const template = [
    {
      label: "Archivo",
      submenu: [{ role: "quit", label: "Salir" }],
    },
    {
      label: "Editar",
      submenu: [
        { role: "undo", label: "Deshacer" },
        { role: "redo", label: "Rehacer" },
        { type: "separator" },
        { role: "cut", label: "Cortar" },
        { role: "copy", label: "Copiar" },
        { role: "paste", label: "Pegar" },
        { role: "selectAll", label: "Seleccionar todo" },
      ],
    },
    {
      label: "Ver",
      submenu: [
        { role: "reload", label: "Recargar" },
        { role: "forceReload", label: "Recargar sin caché" },
        { type: "separator" },
        { role: "resetZoom", label: "Tamaño normal" },
        { role: "zoomIn", label: "Ampliar" },
        { role: "zoomOut", label: "Reducir" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Pantalla completa" },
        ...(app.isPackaged
          ? []
          : [
              { type: "separator" },
              { role: "toggleDevTools", label: "Herramientas de desarrollo" },
            ]),
      ],
    },
    {
      label: "Ayuda",
      submenu: [
        {
          label: "Abrir en el navegador",
          click: () => openExternal(APP_URL),
        },
        {
          label: "Acerca de Lagrange Academia",
          click: () => {
            void dialog.showMessageBox({
              type: "info",
              title: APP_NAME,
              message: `${APP_NAME} ${app.getVersion()}`,
              detail: `Electron ${process.versions.electron}\nChrome ${process.versions.chrome}\n\n${APP_URL}`,
              buttons: ["Cerrar"],
            });
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const state = readWindowState();
  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: APP_NAME,
    backgroundColor: "#f7f5ef",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "..", "public", "icons", "icon-512.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true,
      devTools: !app.isPackaged || process.env.LAGRANGE_DEVTOOLS === "1",
    },
  });

  if (state.maximized) mainWindow.maximize();

  secureContents(mainWindow.webContents);

  mainWindow.once("ready-to-show", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.show();
  });

  mainWindow.webContents.on(
    "did-fail-load",
    (_event, errorCode, _description, validatedUrl, isMainFrame) => {
      if (!isMainFrame || errorCode === -3) return;
      if (!validatedUrl || validatedUrl.startsWith(APP_ORIGIN)) showOffline();
    },
  );

  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const action = dialog.showMessageBoxSync(mainWindow, {
      type: "error",
      title: APP_NAME,
      message: "La ventana se ha detenido.",
      detail: `Motivo: ${details.reason}`,
      buttons: ["Reintentar", "Cerrar"],
      defaultId: 0,
      cancelId: 1,
    });
    if (action === 0) mainWindow.reload();
    else app.quit();
  });

  mainWindow.on("close", saveWindowState);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  loadApp();
}

function configureSession() {
  const allowedPermissions = new Set([
    "clipboard-read",
    "clipboard-sanitized-write",
    "notifications",
    "fullscreen",
    "pointerLock",
  ]);

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(allowedPermissions.has(permission) && isTrustedUrl(webContents.getURL()));
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return allowedPermissions.has(permission) && isTrustedUrl(requestingOrigin);
  });

  session.defaultSession.on("will-download", (_event, item) => {
    item.setSaveDialogOptions({
      title: "Guardar archivo",
      defaultPath: path.join(app.getPath("downloads"), item.getFilename()),
    });
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.on("web-contents-created", (_event, contents) => {
    contents.on("will-attach-webview", (event) => event.preventDefault());
  });

  app.whenReady().then(() => {
    if (process.platform === "win32") app.setAppUserModelId("com.platonias.lagrange");
    configureSession();
    buildMenu();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  ipcMain.on("lagrange:retry", (event) => {
    if (!isTrustedSender(event)) return;
    loadApp();
  });

  ipcMain.handle("lagrange:open-external", (event, url) => {
    if (!isTrustedSender(event)) return false;
    return openExternal(url);
  });

  ipcMain.handle("lagrange:app-info", () => ({
    name: APP_NAME,
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    appUrl: APP_URL,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
  }));
}
