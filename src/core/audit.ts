import { createHash } from "node:crypto";
import { redact } from "./redact";
export interface AuditEntry { at: string; event: string; detail: string; previousHash: string; hash: string; }
export function appendAudit(entries: AuditEntry[], event: string, detail: string, at = new Date().toISOString()): AuditEntry {
  const previousHash = entries.at(-1)?.hash ?? "GENESIS";
  const safeDetail = redact(detail);
  const hash = createHash("sha256").update(`${previousHash}|${at}|${event}|${safeDetail}`).digest("hex");
  const entry = { at, event, detail: safeDetail, previousHash, hash };
  entries.push(entry);
  return entry;
}
export function verifyAudit(entries: AuditEntry[]): boolean {
  let previousHash = "GENESIS";
  for (const entry of entries) {
    const expected = createHash("sha256").update(`${previousHash}|${entry.at}|${entry.event}|${entry.detail}`).digest("hex");
    if (entry.previousHash !== previousHash || entry.hash !== expected) return false;
    previousHash = entry.hash;
  }
  return true;
}
