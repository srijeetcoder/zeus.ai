type PlanStep = { title: string; action: string; risk: string; requiresApproval: boolean; acceptance: string };
type TaskPlan = { task: string; risk: string; steps: PlanStep[]; guardrails: string[] };
declare const zeus: { plan(task: string): Promise<TaskPlan>; securityStatus(): Promise<{ vaultAvailable: boolean; credentialNames: string[]; auditEntries: number }> };
const taskEl = document.querySelector<HTMLTextAreaElement>("#task")!;
const resultEl = document.querySelector<HTMLElement>("#result")!;
const vaultEl = document.querySelector<HTMLElement>("#vault")!;
void zeus.securityStatus().then((s) => { vaultEl.textContent = s.vaultAvailable ? `Vault ready · ${s.credentialNames.length} keys` : "Vault unavailable"; });
document.querySelector("#plan")!.addEventListener("click", async () => {
  const plan = await zeus.plan(taskEl.value);
  resultEl.classList.remove("muted");
  resultEl.innerHTML = `<h2>${plan.risk.toUpperCase()} risk plan</h2><ol>${plan.steps.map((s) => `<li><strong>${s.title}</strong><span class="badge">${s.action}</span>${s.requiresApproval ? '<span class="badge">approval required</span>' : ""}<br><small>${s.acceptance}</small></li>`).join("")}</ol><h3>Guardrails</h3><ul>${plan.guardrails.map((g) => `<li>${g}</li>`).join("")}</ul>`;
});
