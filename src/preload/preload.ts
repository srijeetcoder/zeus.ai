import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("zeus", {
  plan: (task: string) => ipcRenderer.invoke("zeus:plan", task),
  securityStatus: () => ipcRenderer.invoke("zeus:security-status"),
});
