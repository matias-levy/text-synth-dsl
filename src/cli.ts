#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, resolve } from "node:path";
import { compile } from "./compiler.js";

const usage = "Usage: textsynth <input.txt> [output]";

const args = process.argv.slice(2);

if (args.length < 1 || args[0] === "-h" || args[0] === "--help") {
  console.error(usage);
  process.exit(args.length < 1 ? 1 : 0);
}

const inputPath = resolve(args[0]!);
const outputPath =
  args[1] ??
  resolve(
    dirname(inputPath),
    `${basename(inputPath, extname(inputPath))}.out`
  );

try {
  const program = readFileSync(inputPath, "utf-8");
  const output = compile(program);
  writeFileSync(outputPath, output);
  console.log(`Wrote ${outputPath}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
