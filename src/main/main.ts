import { app, BrowserWindow, ipcMain } from "electron";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { createPlan } from "../core/planner";
import { appendAudit, type AuditEntry } from "../core/audit";
import { Vault } from "./vault";
const audit: AuditEntry[] = [];
let vault: Vault;
function assertString(value: unknown, max = 4000): string {
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid input");
  return value;
}
function createWindow(): void {
  const win = new BrowserWindow({
    width: 1180, height: 820, backgroundColor: "#0b0f14",
    webPreferences: { preload: join(__dirname, "../preload/preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  void win.loadFile(join(__dirname, "../renderer/index.html")).then(async () => {
    const capturePath = process.env.ZEUS_CAPTURE;
    if (!capturePath) return;
    if (process.env.ZEUS_THEME === "light" || process.env.ZEUS_THEME === "dark") {
      await win.webContents.executeJavaScript(`document.documentElement.dataset.theme = ${JSON.stringify(process.env.ZEUS_THEME)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 800));
    const image = await win.webContents.capturePage();
    writeFileSync(capturePath, image.toPNG());
    app.quit();
  });
}
app.whenReady().then(() => {
  vault = new Vault(app.getPath("userData"));
  ipcMain.handle("zeus:plan", (_event, task: unknown) => {
    const plan = createPlan(assertString(task));
    appendAudit(audit, "plan.created", plan.task);
    return plan;
  });
  ipcMain.handle("zeus:security-status", () => ({ vaultAvailable: vault.available(), credentialNames: vault.listNames(), auditEntries: audit.length }));
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
