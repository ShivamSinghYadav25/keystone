#!/usr/bin/env node
/**
 * Backend verification script: compiles the Spring Boot application and
 * exits non-zero when Maven reports any error.
 *
 * Usage: node scripts/verify-backend.mjs [--skip-tests]
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const wrapper = join(root, "mvnw");

const mavenCmd = existsSync(wrapper) ? wrapper : "mvn";
const skipTests = process.argv.includes("--skip-tests");

const args = ["-B", "clean", "compile"];
if (skipTests) {
  args.splice(1, 0, "-DskipTests");
}

console.log(`> ${mavenCmd} ${args.join(" ")}`);

const result = spawnSync(mavenCmd, args, {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, MAVEN_OPTS: process.env.MAVEN_OPTS ?? "-Xmx1g" },
});

if (result.error) {
  console.error("Failed to start Maven:", result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(`Backend compile FAILED (exit ${result.status})`);
  process.exit(result.status ?? 1);
}

console.log("Backend compile OK");
