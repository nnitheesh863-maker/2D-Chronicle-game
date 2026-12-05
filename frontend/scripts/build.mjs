import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "dist");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(root, "index.html"), path.join(outDir, "index.html"));
fs.cpSync(path.join(root, "src"), path.join(outDir, "src"), { recursive: true });
fs.cpSync(path.join(root, "public"), path.join(outDir, "public"), { recursive: true });

console.log("Built Chronicle Commutator static frontend into dist/");
