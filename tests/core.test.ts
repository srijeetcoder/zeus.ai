import assert from "node:assert/strict";
import test from "node:test";
import { createPlan } from "../src/core/planner";
import { decide, requiresApproval } from "../src/core/permissions";
import { redact } from "../src/core/redact";
import { appendAudit, verifyAudit, type AuditEntry } from "../src/core/audit";
test("planner gates deploy and push", () => {
  const plan = createPlan("Build the app, push to GitHub and deploy it");
  assert.equal(plan.risk, "high");
  assert.equal(plan.steps.find((s) => s.action === "deploy")?.requiresApproval, true);
  assert.equal(plan.steps.find((s) => s.action === "push")?.requiresApproval, true);
});
test("permissions ask before sensitive actions", () => {
  assert.equal(requiresApproval("delete"), true);
  assert.equal(decide("delete", false), "ask");
  assert.equal(decide("test", false), "allow");
});
test("redaction removes secrets", () => {
  assert.equal(redact("api_key=abc123 token: xyz").includes("abc123"), false);
});
test("audit hash chain detects tampering", () => {
  const entries: AuditEntry[] = [];
  appendAudit(entries, "plan.created", "api_key=secret-value", "2026-12-27T00:00:00.000Z");
  assert.equal(entries[0].detail.includes("secret-value"), false);
  assert.equal(verifyAudit(entries), true);
  entries[0].detail = "tampered";
  assert.equal(verifyAudit(entries), false);
});

import { routeTask } from "../src/core/router";
import { assertAllowedEndpoint } from "../src/core/providers";
test("router stays local without keys and uses configured provider with key", () => {
  assert.equal(routeTask("build and test an app", []).provider.id, "zeus-local");
  assert.equal(routeTask("build and test an app", ["GROQ_API_KEY"]).provider.id, "groq");
});
test("provider endpoints are allowlisted", () => {
  assert.equal(assertAllowedEndpoint("https://api.groq.com/openai/v1/chat/completions").hostname, "api.groq.com");
  assert.throws(() => assertAllowedEndpoint("https://evil.example/v1/chat/completions"));
});

import { answerLocal, localModelStats } from "../src/core/localModel";
test("Zeus Core answers locally without keys", () => {
  const answer = answerLocal("hi", createPlan("hi"));
  assert.match(answer, /I'm Zeus/);
  assert.match(answer, /without API keys/);
  assert.ok(localModelStats().examples >= 10);
});

import { addMemory, projectBrief, recallProject, type ProjectMemory } from "../src/core/projectMemory";
test("project memory is isolated and redacted", () => {
  const store: ProjectMemory[] = [];
  addMemory(store, "zeus", "decision", "Use api_key=secret-value in vault only", "2026-12-28T00:00:00.000Z");
  addMemory(store, "mindtrack", "outcome", "Finale pitched", "2026-12-28T00:00:00.000Z");
  assert.equal(recallProject(store, "zeus").length, 1);
  assert.equal(projectBrief(store, "zeus").includes("secret-value"), false);
});
