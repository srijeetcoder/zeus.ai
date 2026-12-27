const PATTERNS = [
  /\b(sk-[A-Za-z0-9_-]{16,})\b/g,
  /\b(ghp_[A-Za-z0-9_]{20,})\b/g,
  /\b(AIza[A-Za-z0-9_-]{20,})\b/g,
  /\b(api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,
];
export function redact(input: string): string {
  let output = input;
  for (const pattern of PATTERNS) output = output.replace(pattern, "[REDACTED]");
  return output;
}
