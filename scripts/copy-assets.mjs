import { cpSync, mkdirSync } from "node:fs";
mkdirSync("dist/src/renderer", { recursive: true });
cpSync("src/renderer/index.html", "dist/src/renderer/index.html");
cpSync("src/renderer/styles.css", "dist/src/renderer/styles.css");
