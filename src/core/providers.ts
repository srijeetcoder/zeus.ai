export type ProviderId = "zeus-local" | "groq" | "openrouter" | "openai" | "gemini" | "claude" | "codex" | "kiro" | "antigravity" | "grok";
export interface ProviderSpec {
  id: ProviderId; label: string; kind: "local" | "api" | "cli";
  credentialName?: string; endpoint?: string; model?: string;
  strengths: string[]; available: boolean; note: string;
}
export const PROVIDERS: ProviderSpec[] = [
  { id: "zeus-local", label: "Zeus Core (local)", kind: "local", strengths: ["plan", "review", "security"], available: true, note: "Always available. No key, no network." },
  { id: "groq", label: "Groq", kind: "api", credentialName: "GROQ_API_KEY", endpoint: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-20b", strengths: ["code", "fast", "test"], available: true, note: "OpenAI-compatible API." },
  { id: "openrouter", label: "OpenRouter", kind: "api", credentialName: "OPENROUTER_API_KEY", endpoint: "https://openrouter.ai/api/v1/chat/completions", model: "openai/gpt-oss-20b:free", strengths: ["code", "research", "review"], available: true, note: "OpenAI-compatible API." },
  { id: "openai", label: "OpenAI", kind: "api", credentialName: "OPENAI_API_KEY", endpoint: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", strengths: ["code", "research", "review"], available: true, note: "OpenAI-compatible API." },
  { id: "gemini", label: "Gemini", kind: "api", credentialName: "GEMINI_API_KEY", strengths: ["research", "vision", "long-context"], available: false, note: "Adapter next: native Gemini format." },
  { id: "claude", label: "Claude", kind: "cli", strengths: ["code", "review", "architecture"], available: false, note: "Adapter next: local CLI bridge." },
  { id: "codex", label: "Codex", kind: "cli", strengths: ["code", "test", "refactor"], available: false, note: "Adapter next: local CLI bridge." },
  { id: "kiro", label: "Kiro", kind: "cli", strengths: ["code", "spec"], available: false, note: "Adapter next: local CLI bridge." },
  { id: "antigravity", label: "Antigravity", kind: "cli", strengths: ["code", "ui"], available: false, note: "Adapter next: local CLI bridge." },
  { id: "grok", label: "Grok", kind: "api", credentialName: "XAI_API_KEY", strengths: ["research", "fast"], available: false, note: "Adapter next: xAI API." },
];
export const ALLOWED_PROVIDER_HOSTS = new Set(["api.groq.com", "openrouter.ai", "api.openai.com"]);
export function assertAllowedEndpoint(endpoint: string): URL {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || !ALLOWED_PROVIDER_HOSTS.has(url.hostname)) throw new Error(`Provider endpoint not allowed: ${url.hostname}`);
  return url;
}
