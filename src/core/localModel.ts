import model from "../data/zeusModel.json";
import type { TaskPlan } from "./types";
type Doc = { prompt: string; response: string; terms: string[] };
const stop = new Set("the a an and or to of in on for with is are i you me my it this that".split(" "));
function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !stop.has(w));
}
export function answerLocal(task: string, plan: TaskPlan): string {
  const terms = tokenize(task);
  const idf = model.idf as Record<string, number>;
  const ranked = (model.docs as Doc[]).map((doc) => ({
    doc,
    score: terms.reduce((sum, term) => sum + (doc.terms.includes(term) ? (idf[term] || 1) : 0), 0),
  })).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const opening = best && best.score > 0
    ? best.doc.response
    : `Got it. I'll treat this as a ${plan.risk}-risk task and work through it locally with Zeus Core.`;
  const steps = plan.steps.map((step, index) => `${index + 1}. ${step.title}`).join("\n");
  return `${opening}\n\nMy plan:\n${steps}\n\nI work without API keys. External models are optional workers, never required.`;
}
export function localModelStats(): { examples: number; terms: number; version: number } {
  return { examples: model.docs.length, terms: Object.keys(model.idf).length, version: model.version };
}
