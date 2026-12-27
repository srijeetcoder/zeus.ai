type PlanStep = { title: string; action: string; risk: string; requiresApproval: boolean; acceptance: string };
type TaskPlan = { task: string; risk: string; steps: PlanStep[]; guardrails: string[] };
type ProviderInfo = { id: string; label: string; kind: string; credentialName?: string; available: boolean; configured: boolean; note: string };
type RunResult = { plan: TaskPlan; provider: string; reason: string; response: string };
declare const zeus: { plan(task: string): Promise<TaskPlan>; run(task: string): Promise<RunResult>; providers(): Promise<ProviderInfo[]>; saveKey(name: string, value: string): Promise<{ saved: string; credentialNames: string[] }>; securityStatus(): Promise<{ vaultAvailable: boolean; credentialNames: string[]; auditEntries: number }> };
const taskEl = document.querySelector<HTMLTextAreaElement>("#task")!;
const threadEl = document.querySelector<HTMLElement>("#thread")!;
const vaultEl = document.querySelector<HTMLElement>("#vault")!;
const themeToggle = document.querySelector<HTMLButtonElement>("#themeToggle")!;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
function setTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
  try { localStorage.setItem("zeus-theme", theme); } catch { /* theme still applies for this session */ }
}
let savedTheme = "dark";
try { savedTheme = localStorage.getItem("zeus-theme") || "dark"; } catch { savedTheme = "dark"; }
setTheme(savedTheme === "light" ? "light" : "dark");
themeToggle.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
document.querySelector("#newTask")!.addEventListener("click", () => {
  taskEl.value = "";
  threadEl.innerHTML = '<div class="empty"><h2>Start with a task</h2><p>Research, build, test and review — with approvals for push, deploy, spend and delete.</p></div>';
  taskEl.focus();
});
void zeus.securityStatus().then((s) => { vaultEl.textContent = s.vaultAvailable ? `Vault ready · ${s.credentialNames.length} keys` : "Vault unavailable"; });
async function createPlan(): Promise<void> {
  const task = taskEl.value.trim();
  if (!task) { taskEl.focus(); return; }
  threadEl.innerHTML = `<div class="message user">${escapeHtml(task)}</div><div class="message zeus">Zeus is routing this task…</div>`;
  const result = await zeus.run(task);
  const plan = result.plan;
  threadEl.innerHTML = `<div class="message user">${escapeHtml(task)}</div><div class="message zeus"><p>${escapeHtml(result.response)}</p><small>${escapeHtml(result.provider)} · ${escapeHtml(result.reason)}</small><details class="plan-details"><summary>${escapeHtml(plan.risk.toUpperCase())} risk plan</summary><ol>${plan.steps.map((s) => `<li><strong>${escapeHtml(s.title)}</strong><span class="badge">${escapeHtml(s.action)}</span>${s.requiresApproval ? '<span class="badge">approval required</span>' : ""}<br><small>${escapeHtml(s.acceptance)}</small></li>`).join("")}</ol><h3>Guardrails</h3><ul>${plan.guardrails.map((g) => `<li>${escapeHtml(g)}</li>`).join("")}</ul></details></div>`;
  threadEl.scrollTop = threadEl.scrollHeight;
}
document.querySelector("#plan")!.addEventListener("click", () => { void createPlan(); });
taskEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void createPlan(); }
});

async function showKeys(): Promise<void> {
  const providers = await zeus.providers();
  const keyProviders = providers.filter((provider) => provider.credentialName && provider.available);
  threadEl.innerHTML = `<div class="message zeus"><h2>Provider keys</h2><p>Keys go straight into the OS vault. Zeus never shows them again.</p><div class="key-form"><select id="keyProvider">${keyProviders.map((provider) => `<option value="${escapeHtml(provider.credentialName!)}">${escapeHtml(provider.label)}</option>`).join("")}</select><input id="keyValue" type="password" autocomplete="off" placeholder="Paste API key"><button id="saveKey" class="send">Save to vault</button><small id="keyStatus"></small></div><div class="provider-list">${providers.map((provider) => `<div class="provider-row"><div><strong>${escapeHtml(provider.label)}</strong><small>${escapeHtml(provider.note)}</small></div><span class="badge">${provider.configured ? "ready" : provider.available ? "needs key" : "soon"}</span></div>`).join("")}</div></div>`;
  document.querySelector("#saveKey")!.addEventListener("click", async () => {
    const name = document.querySelector<HTMLSelectElement>("#keyProvider")!.value;
    const input = document.querySelector<HTMLInputElement>("#keyValue")!;
    const status = document.querySelector<HTMLElement>("#keyStatus")!;
    try {
      const saved = await zeus.saveKey(name, input.value);
      input.value = "";
      status.textContent = `Saved ${saved.saved}. Routing is live.`;
      const security = await zeus.securityStatus();
      vaultEl.textContent = security.vaultAvailable ? `Vault ready · ${security.credentialNames.length} keys` : "Vault unavailable";
    } catch (error) { status.textContent = error instanceof Error ? error.message : "Could not save key"; }
  });
}
document.querySelector("#keysNav")!.addEventListener("click", () => { void showKeys(); });
