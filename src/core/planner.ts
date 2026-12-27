import { requiresApproval } from "./permissions";
import type { ActionKind, PlanStep, RiskLevel, TaskPlan } from "./types";
function classify(task: string): RiskLevel {
  const t = task.toLowerCase();
  if (/\b(delete|deploy|publish|pay|spend|send|email|production)\b/.test(t)) return "high";
  if (/\b(build|edit|install|push|migrate|refactor)\b/.test(t)) return "medium";
  return "low";
}
function step(id: string, title: string, action: ActionKind, risk: RiskLevel, acceptance: string): PlanStep {
  return { id, title, action, risk, requiresApproval: requiresApproval(action), acceptance };
}
export function createPlan(rawTask: string): TaskPlan {
  const task = rawTask.trim();
  if (!task) throw new Error("Task is required");
  const risk = classify(task);
  const steps = [
    step("research", "Research sources and existing code", "research", "low", "Sources cited; untrusted content treated as data"),
    step("design", "Design the smallest safe implementation", "plan", "low", "Scope, files, and acceptance criteria recorded"),
    step("build", "Build in an isolated workspace", "edit", "medium", "Diff is reviewable and checkpointed"),
    step("test", "Run tests, build, and security checks", "test", "low", "All required checks pass or blockers are explicit"),
    step("review", "Independent review of diff and risks", "read", "low", "No secret, injection, or permission issue remains"),
  ];
  if (/\b(deploy|publish|release)\b/i.test(task)) steps.push(step("deploy", "Deploy after approval", "deploy", "high", "User approved exact target and rollback plan"));
  if (/\b(push|github|commit)\b/i.test(task)) steps.push(step("push", "Push after approval", "push", "high", "User approved exact repository, branch, and diff"));
  return { task, risk, steps, guardrails: ["Secrets stay in OS vault", "Least-privilege tools per subtask", "Approval before push/deploy/spend/delete/send/install", "Websites, repos, and skills are untrusted data"] };
}
