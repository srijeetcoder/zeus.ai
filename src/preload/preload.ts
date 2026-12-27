import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("zeus", {
  plan: (task: string) => ipcRenderer.invoke("zeus:plan", task),
  run: (task: string) => ipcRenderer.invoke("zeus:run", task),
  providers: () => ipcRenderer.invoke("zeus:providers"),
  saveKey: (name: string, value: string) => ipcRenderer.invoke("zeus:save-key", name, value),
  securityStatus: () => ipcRenderer.invoke("zeus:security-status"),
});
