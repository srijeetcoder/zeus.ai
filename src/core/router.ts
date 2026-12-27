import { PROVIDERS, type ProviderSpec } from "./providers";
export interface RouteDecision { provider: ProviderSpec; reason: string; needsKey: boolean; }
function taskKinds(task: string): string[] {
  const t = task.toLowerCase(); const kinds = ["plan"];
  if (/code|build|app|bug|fix|refactor|test|deploy|api|website|software/.test(t)) kinds.push("code", "test");
  if (/research|compare|latest|search|website|docs/.test(t)) kinds.push("research");
  if (/review|security|audit|risk/.test(t)) kinds.push("review", "security");
  if (/design|ui|layout|screen/.test(t)) kinds.push("ui");
  return kinds;
}
export function routeTask(task: string, credentialNames: string[]): RouteDecision {
  const kinds = taskKinds(task);
  const scored = PROVIDERS.filter((p) => p.available).map((provider) => {
    let score = provider.strengths.filter((s) => kinds.includes(s)).length * 10;
    if (provider.id === "zeus-local") score += 5;
    if (provider.credentialName && credentialNames.includes(provider.credentialName)) score += 50;
    if (provider.credentialName && !credentialNames.includes(provider.credentialName)) score -= 100;
    return { provider, score };
  }).sort((a, b) => b.score - a.score);
  const provider = scored[0].provider;
  return {
    provider,
    needsKey: Boolean(provider.credentialName && !credentialNames.includes(provider.credentialName)),
    reason: provider.id === "zeus-local"
      ? "No configured external provider key, so Zeus Core handles it locally."
      : `${provider.label} matches this task and its key is in the vault.`,
  };
}
