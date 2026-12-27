import { app, BrowserWindow, ipcMain } from "electron";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { createPlan } from "../core/planner";
import { appendAudit, type AuditEntry } from "../core/audit";
import { Vault } from "./vault";
import { PROVIDERS } from "../core/providers";
import { routeTask } from "../core/router";
import { callOpenAiCompatible } from "./providerClient";
import { answerLocal } from "../core/localModel";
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
    if (process.env.ZEUS_TASK) {
      await win.webContents.executeJavaScript(`document.querySelector("#task").value = ${JSON.stringify(process.env.ZEUS_TASK)}; document.querySelector("#plan").click();`);
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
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
  ipcMain.handle("zeus:providers", () => PROVIDERS.map((provider) => ({ ...provider, configured: provider.id === "zeus-local" || Boolean(provider.credentialName && vault.listNames().includes(provider.credentialName)) })));
  ipcMain.handle("zeus:save-key", (_event, name: unknown, value: unknown) => {
    const credentialName = assertString(name, 64);
    const secret = assertString(value, 500);
    if (!PROVIDERS.some((provider) => provider.credentialName === credentialName)) throw new Error("Unknown provider credential");
    if (secret.trim().length < 8) throw new Error("Key looks too short");
    vault.set(credentialName, secret.trim());
    appendAudit(audit, "vault.key_saved", credentialName);
    return { saved: credentialName, credentialNames: vault.listNames() };
  });
  ipcMain.handle("zeus:run", async (_event, task: unknown) => {
    const text = assertString(task);
    const plan = createPlan(text);
    const route = routeTask(text, vault.listNames());
    appendAudit(audit, "task.routed", `${route.provider.id}: ${text}`);
    let response: string;
    if (route.provider.id === "zeus-local") {
      response = answerLocal(text, plan);
    } else {
      const key = route.provider.credentialName ? vault.getForMainProcessOnly(route.provider.credentialName) : null;
      if (!key) throw new Error(`${route.provider.label} key is missing from the vault`);
      response = await callOpenAiCompatible(route.provider, key, text);
    }
    appendAudit(audit, "task.completed", route.provider.id);
    return { plan, provider: route.provider.label, reason: route.reason, response };
  });
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
