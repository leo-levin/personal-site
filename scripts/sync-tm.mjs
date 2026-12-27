// Rebuilds tm-lang's browser bundle and copies it to public/tm-lang/tm.js,
// and copies its README to src/tm-lang/README.md for the /tm-lang/docs/ page.
// Runs before `npm run dev` and `npm run build`.
//
// The bundle comes from the Koka version: koka compiles koka/web.kk to one JS
// file per module, and esbuild joins them into one that sets window.TM.
//
// If ../tm-lang-func or koka isn't there (e.g. on Cloudflare's build), it
// skips and the committed copies are used as-is.
// With --strict (used by `build`), a Koka build failure fails the site build,
// so a stale tm.js never gets deployed by accident.

import { existsSync, mkdirSync, mkdtempSync, copyFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmRepo = path.resolve(root, "../tm-lang-func");
const dest = path.join(root, "public/tm-lang/tm.js");
const strict = process.argv.includes("--strict");
const readmeSrc = path.join(tmRepo, "README.md");
const readmeDest = path.join(root, "src/tm-lang/README.md");

const log = (msg) => console.log(`[sync-tm] ${msg}`);

if (!existsSync(tmRepo)) {
  log(`${tmRepo} not found, using committed copies`);
  process.exit(0);
}

const out = mkdtempSync(path.join(tmpdir(), "tm-lang-"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

try {
  execFileSync("koka", ["--target=js", "-O2", "-v0", "--library", `--outputdir=${out}`, "web.kk"], {
    cwd: path.join(tmRepo, "koka"),
    stdio: "inherit",
  });
  mkdirSync(path.dirname(dest), { recursive: true });
  const { build } = await import("esbuild");
  await build({
    stdin: {
      contents: `import { load, start, next, run } from "./web.mjs";
window.TM = { load, start, step: next, run };`,
      resolveDir: out,
    },
    bundle: true,
    minify: true,
    format: "iife",
    outfile: dest,
    logLevel: "warning",
  });
} catch (err) {
  if (err.code === "ENOENT" && err.path === "koka") {
    log("koka not found, using committed copies");
    process.exit(0);
  }
  log("Koka build failed" + (strict ? "" : ", keeping the old tm.js"));
  if (err.message) log(err.message);
  process.exit(strict ? 1 : 0);
}

log(`built ${path.relative(root, dest)}`);

mkdirSync(path.dirname(readmeDest), { recursive: true });
copyFileSync(readmeSrc, readmeDest);
log(`copied README to ${path.relative(root, readmeDest)}`);
