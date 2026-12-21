// Rebuilds tm-lang's browser bundle and copies it to public/tm-lang/tm.js,
// and copies its README to src/tm-lang/README.md for the /tm-lang/docs/ page.
// Runs before `npm run dev` and `npm run build`.
//
// If ../tm-lang-func or opam isn't there (e.g. on Cloudflare's build), it
// skips and the committed copies are used as-is.
// With --strict (used by `build`), an OCaml build failure fails the site build,
// so a stale tm.js never gets deployed by accident.

import { existsSync, mkdirSync, copyFileSync, rmSync, chmodSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmRepo = path.resolve(root, "../tm-lang-func");
const target = "js/tm_js.bc.js";
const built = path.join(tmRepo, "_build/default", target);
const dest = path.join(root, "public/tm-lang/tm.js");
const strict = process.argv.includes("--strict");
const readmeSrc = path.join(tmRepo, "README.md");
const readmeDest = path.join(root, "src/tm-lang/README.md");

const log = (msg) => console.log(`[sync-tm] ${msg}`);

if (!existsSync(tmRepo)) {
  log(`${tmRepo} not found, using committed copies`);
  process.exit(0);
}

try {
  execFileSync("opam", ["exec", "--", "dune", "build", "--profile", "release", `./${target}`], {
    cwd: tmRepo,
    stdio: "inherit",
  });
} catch (err) {
  if (err.code === "ENOENT") {
    log("opam not found, using committed copies");
    process.exit(0);
  }
  log("dune build failed" + (strict ? "" : ", keeping the old tm.js"));
  process.exit(strict ? 1 : 0);
}

mkdirSync(path.dirname(dest), { recursive: true });
rmSync(dest, { force: true }); // dune output is read-only
copyFileSync(built, dest);
chmodSync(dest, 0o644);
log(`copied to ${path.relative(root, dest)}`);

mkdirSync(path.dirname(readmeDest), { recursive: true });
copyFileSync(readmeSrc, readmeDest);
log(`copied README to ${path.relative(root, readmeDest)}`);
