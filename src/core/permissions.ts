import type { ActionKind } from "./types";
const APPROVAL_REQUIRED = new Set<ActionKind>(["install", "push", "deploy", "spend", "delete", "send"]);
export function requiresApproval(action: ActionKind): boolean { return APPROVAL_REQUIRED.has(action); }
export function decide(action: ActionKind, approved: boolean): "allow" | "ask" {
  if (!requiresApproval(action)) return "allow";
  return approved ? "allow" : "ask";
}
