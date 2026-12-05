import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, "..");
const outDir = path.join(frontendRoot, "dist");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(frontendRoot, "index.html"), path.join(outDir, "index.html"));
fs.cpSync(path.join(frontendRoot, "src"), path.join(outDir, "src"), { recursive: true });
fs.cpSync(path.join(frontendRoot, "public"), path.join(outDir, "public"), { recursive: true });

console.log(`Built Chronicle Commutator static frontend into ${outDir}`);
