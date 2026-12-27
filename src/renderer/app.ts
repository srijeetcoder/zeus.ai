type PlanStep = { title: string; action: string; risk: string; requiresApproval: boolean; acceptance: string };
type TaskPlan = { task: string; risk: string; steps: PlanStep[]; guardrails: string[] };
declare const zeus: { plan(task: string): Promise<TaskPlan>; securityStatus(): Promise<{ vaultAvailable: boolean; credentialNames: string[]; auditEntries: number }> };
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
  threadEl.innerHTML = `<div class="message user">${escapeHtml(task)}</div><div class="message zeus">Planning…</div>`;
  const plan = await zeus.plan(task);
  threadEl.innerHTML = `<div class="message user">${escapeHtml(task)}</div><div class="message zeus"><h2>${escapeHtml(plan.risk.toUpperCase())} risk plan</h2><ol>${plan.steps.map((s) => `<li><strong>${escapeHtml(s.title)}</strong><span class="badge">${escapeHtml(s.action)}</span>${s.requiresApproval ? '<span class="badge">approval required</span>' : ""}<br><small>${escapeHtml(s.acceptance)}</small></li>`).join("")}</ol><h3>Guardrails</h3><ul>${plan.guardrails.map((g) => `<li>${escapeHtml(g)}</li>`).join("")}</ul></div>`;
  threadEl.scrollTop = threadEl.scrollHeight;
}
document.querySelector("#plan")!.addEventListener("click", () => { void createPlan(); });
taskEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void createPlan(); }
});
