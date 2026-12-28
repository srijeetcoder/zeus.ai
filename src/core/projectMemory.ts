import { redact } from "./redact";
export type MemoryKind = "decision" | "checkpoint" | "failure" | "outcome" | "preference";
export interface ProjectMemory { id: string; project: string; kind: MemoryKind; text: string; createdAt: string; }
export function addMemory(store: ProjectMemory[], project: string, kind: MemoryKind, text: string, createdAt = new Date().toISOString()): ProjectMemory {
  const entry = { id: `${project}:${store.length + 1}`, project, kind, text: redact(text).slice(0, 2000), createdAt };
  store.push(entry); return entry;
}
export function recallProject(store: ProjectMemory[], project: string, query = ""): ProjectMemory[] {
  const words = query.toLowerCase().split(/\W+/).filter(Boolean);
  return store.filter(m => m.project === project)
    .map(m => ({ m, score: words.filter(w => m.text.toLowerCase().includes(w)).length }))
    .sort((a,b) => b.score - a.score || b.m.createdAt.localeCompare(a.m.createdAt))
    .map(x => x.m);
}
export function projectBrief(store: ProjectMemory[], project: string): string {
  const items = recallProject(store, project).slice(0, 8);
  return items.length ? items.map(m => `- ${m.kind}: ${m.text}`).join("\n") : "No project memory yet.";
}
