const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld(
  "lagrangeDesktop",
  Object.freeze({
    isDesktop: true,
    platform: process.platform,
    versions: Object.freeze({
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    }),
    retry: () => ipcRenderer.send("lagrange:retry"),
    openExternal: (url) => ipcRenderer.invoke("lagrange:open-external", String(url)),
    appInfo: () => ipcRenderer.invoke("lagrange:app-info"),
  }),
);
