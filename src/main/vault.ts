import { safeStorage } from "electron";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
type VaultFile = Record<string, string>;
/** OS-backed encrypted vault. Secret values are main-process only. */
export class Vault {
  private readonly file: string;
  constructor(userDataDir: string) { this.file = join(userDataDir, "vault.json"); }
  private read(): VaultFile {
    if (!existsSync(this.file)) return {};
    return JSON.parse(readFileSync(this.file, "utf8")) as VaultFile;
  }
  private write(data: VaultFile): void {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 0o600 });
  }
  available(): boolean { return safeStorage.isEncryptionAvailable(); }
  listNames(): string[] { return Object.keys(this.read()).sort(); }
  set(name: string, value: string): void {
    if (!this.available()) throw new Error("OS secure storage is unavailable");
    if (!/^[A-Z0-9_]{2,64}$/.test(name)) throw new Error("Invalid credential name");
    const data = this.read();
    data[name] = safeStorage.encryptString(value).toString("base64");
    this.write(data);
  }
  getForMainProcessOnly(name: string): string | null {
    const encoded = this.read()[name];
    if (!encoded || !this.available()) return null;
    return safeStorage.decryptString(Buffer.from(encoded, "base64"));
  }
  delete(name: string): void { const data = this.read(); delete data[name]; this.write(data); }
}
