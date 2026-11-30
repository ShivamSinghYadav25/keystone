#!/usr/bin/env node
/**
 * Verifies that every endpoint the frontend calls exists on the backend with the
 * same HTTP method and path. Compares frontend/src/lib/endpoints.js against the
 * @RequestMapping / @GetMapping / ... annotations in the Spring controllers.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const controllerDir = join(
  root,
  "src/main/java/com/zidio/keystones/controller"
);

const METHOD_ANNOTATIONS = {
  GetMapping: "get",
  PostMapping: "post",
  PutMapping: "put",
  PatchMapping: "patch",
  DeleteMapping: "delete",
  RequestMapping: null,
};

const normalize = (path) =>
  `/${path}`
    .replace(/\/+/g, "/")
    .replace(/\/$/, "")
    .replace(/\{[^}]+\}/g, ":param")
    .replace(/:\w+/g, ":param");

const backend = new Set();

for (const file of readdirSync(controllerDir).filter((f) => f.endsWith(".java"))) {
  const source = readFileSync(join(controllerDir, file), "utf8");
  const baseMatch = source.match(/@RequestMapping\("([^"]*)"\)/);
  const base = baseMatch ? baseMatch[1] : "";

  const annotationRe =
    /@(Get|Post|Put|Patch|Delete)Mapping(?:\("([^"]*)"\))?/g;
  let match;
  while ((match = annotationRe.exec(source)) !== null) {
    const method = match[1].toLowerCase();
    const path = match[2] ?? "";
    backend.add(`${method} ${normalize(`${base}${path}`)}`);
  }

  // Class-level @RequestMapping without a specific HTTP method mapping is a
  // controller base only and needs no separate entry.
  void METHOD_ANNOTATIONS;
}

const endpointsSource = readFileSync(
  join(root, "frontend/src/lib/endpoints.js"),
  "utf8"
);

const frontend = [];
const entryRe = /method:\s*"(\w+)",\s*path:\s*"([^"]+)"/g;
let entry;
while ((entry = entryRe.exec(endpointsSource)) !== null) {
  frontend.push({ method: entry[1].toLowerCase(), path: entry[2] });
}

const missing = frontend.filter(
  ({ method, path }) => !backend.has(`${method} ${normalize(path)}`)
);

console.log(`Backend routes discovered: ${backend.size}`);
console.log(`Frontend endpoint descriptors: ${frontend.length}`);

if (missing.length > 0) {
  console.error("\nEndpoints called by the frontend but missing on the backend:");
  for (const { method, path } of missing) {
    console.error(`  ${method.toUpperCase()} ${path}`);
  }
  process.exit(1);
}

const unused = [...backend].filter(
  (route) =>
    !frontend.some(
      ({ method, path }) => `${method} ${normalize(path)}` === route
    )
);
if (unused.length > 0) {
  console.log(`\nBackend routes not used by the frontend (${unused.length}):`);
  for (const route of unused.sort()) console.log(`  ${route.toUpperCase()}`);
}

console.log("\nOK: every frontend API call matches a backend route.");
