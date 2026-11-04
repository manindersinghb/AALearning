import { lstatSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
export function projectPath(input) {
  const target = resolve(root, input);
  const inside = path => { const part = relative(root, path); return !isAbsolute(part) && part !== '..' && !part.startsWith('..\\') && !part.startsWith('../'); };
  if (!inside(target)) throw new Error(`Path escapes project: ${input}`);
  let cursor = target;
  while (true) {
    try { if (!inside(realpathSync(cursor))) throw new Error(`Link escapes project: ${input}`); break; }
    catch (error) { if (error.code !== 'ENOENT') throw error; cursor = dirname(cursor); }
  }
  return target;
}
function inspect(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    projectPath(path);
    if (lstatSync(path).isSymbolicLink()) continue;
    if (entry.isDirectory() && !['node_modules', '.cache', '.git', '.expo', 'dist'].includes(entry.name)) inspect(path);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  inspect(root);
  for (const path of ['../outside', 'assets/../../outside']) {
    let blocked = false;
    try { projectPath(path); } catch { blocked = true; }
    if (!blocked) throw new Error(`Traversal was not blocked: ${path}`);
  }
  console.log('Project paths verified; parent traversal blocked. This does not replace the OS sandbox.');
}
