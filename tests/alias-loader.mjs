// tests/alias-loader.mjs
// Test-only module loader: resolves the repo's '@/...' import alias to
// the repo root so plain `node --test` can import API route files
// (routes import '@/lib/...' and node has no alias support on its own).
// Only specifiers starting with '@/' are rewritten; everything else
// passes through untouched. Next resolves extensionless imports — node
// does not — so the literal path is tried first, then the house
// extensions, then an index file.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { existsSync, statSync } from 'node:fs';

const ROOT = path.resolve(import.meta.dirname, '..');

export async function resolve(specifier, context, nextResolve) {
  if (typeof specifier === 'string' && specifier.startsWith('@/')) {
    const base = path.join(ROOT, specifier.slice(2));
    const candidates = [
      base,
      ...['.js', '.jsx', '.ts', '.tsx'].map((ext) => base + ext),
      ...['.js', '.jsx', '.ts', '.tsx'].map((ext) => path.join(base, 'index' + ext)),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    // Nothing on disk — return the literal path so the failure names
    // the specifier instead of silently resolving elsewhere.
    return { url: pathToFileURL(base).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
