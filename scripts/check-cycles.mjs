#!/usr/bin/env node
/**
 * Lightweight dependency-cycle check for `src/`.
 *
 * - Resolves `@/...` (→ `src/...`) and relative imports to `.ts` / `.tsx` / index files.
 * - Follows both `import … from` and `export … from` (barrel files are part of the graph).
 * - Ignores type-only imports/exports: TypeScript erases them at build time, so they
 *   cannot create a runtime cycle.
 *
 * No dependencies, no config. Run with `npm run check:cycles`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = path.posix.join(fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/'), 'src');

if (!fs.existsSync(srcRoot)) {
  console.error(`check-cycles: source directory not found: ${srcRoot}`);
  process.exit(1);
}

/** @returns {string[]} */
function collectModules(dir) {
  const modules = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.posix.join(dir.replaceAll('\\', '/'), entry.name);
    if (entry.isDirectory()) modules.push(...collectModules(full));
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) modules.push(full);
  }
  return modules;
}

const statementRe = /^\s*(?:import|export)\s+(type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm;

/** @returns {string | null} */
function resolveSpecifier(fromFile, specifier) {
  if (!specifier.startsWith('@/') && !specifier.startsWith('.')) return null;
  const base = specifier.startsWith('@/')
    ? path.posix.join(srcRoot, specifier.slice(2))
    : path.posix.resolve(path.posix.dirname(fromFile), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
  return candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null;
}

const graph = new Map();
for (const file of collectModules(srcRoot)) {
  const source = fs.readFileSync(file, 'utf8');
  const dependencies = new Set();
  let match;
  while ((match = statementRe.exec(source))) {
    if (match[1]) continue; // type-only import/export
    const target = resolveSpecifier(file, match[2]);
    if (target && target !== file) dependencies.add(target);
  }
  graph.set(file, dependencies);
}

const cycles = new Map();
const state = new Map();
const stack = [];

/** @param {string} module */
function visit(module) {
  state.set(module, 1);
  stack.push(module);
  for (const dependency of graph.get(module) ?? []) {
    const dependencyState = state.get(dependency) ?? 0;
    if (dependencyState === 0) visit(dependency);
    else if (dependencyState === 1) {
      const cycle = stack.slice(stack.indexOf(dependency));
      const key = [...cycle].sort().join('|');
      if (!cycles.has(key)) cycles.set(key, cycle);
    }
  }
  stack.pop();
  state.set(module, 2);
}

for (const module of graph.keys()) {
  if ((state.get(module) ?? 0) === 0) visit(module);
}

const relative = (file) => file.replace(`${srcRoot}/`, 'src/');
if (cycles.size === 0) {
  console.log(`check-cycles: ${graph.size} modules scanned, no dependency cycles found.`);
} else {
  console.error(`check-cycles: ${graph.size} modules scanned, ${cycles.size} dependency cycle(s) found:`);
  for (const cycle of cycles.values()) {
    console.error(`\n  cycle (${cycle.length} modules):`);
    for (const module of cycle) console.error(`    ${relative(module)}`);
  }
  process.exitCode = 1;
}
