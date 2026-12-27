export type RiskLevel = "low" | "medium" | "high";
export type ActionKind = "read" | "plan" | "research" | "edit" | "test" | "install" | "push" | "deploy" | "spend" | "delete" | "send";
export interface PlanStep { id: string; title: string; action: ActionKind; risk: RiskLevel; requiresApproval: boolean; acceptance: string; }
export interface TaskPlan { task: string; risk: RiskLevel; steps: PlanStep[]; guardrails: string[]; }
