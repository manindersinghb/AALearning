import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { root, projectPath } from './check-boundary.mjs';

const json = path => JSON.parse(readFileSync(projectPath(path), 'utf8'));
const pkg = json('package.json');
const lock = json('package-lock.json');
const app = json('app.json').expo;
const hosting = json('vercel.json');
assert.equal(app.version, pkg.version, 'App and package versions must match.');
assert.equal(lock.version, pkg.version, 'Lockfile version must match.');
assert.equal(lock.packages[''].version, pkg.version, 'Lockfile root version must match.');
assert.equal(hosting.outputDirectory, 'dist/web');
assert.equal(app.web.output, 'single');
const output = projectPath(hosting.outputDirectory);
assert.ok(!readdirSync(output).includes('node_modules'), 'Dependency sources must not be published.');
assert.ok(readFileSync(projectPath(join(output, 'index.html')), 'utf8').includes('<html'), 'Build the web release first.');
let files = 0, bytes = 0, audio = 0, scripts = 0;
const forbidden = new Set(['.onnx', '.bin', '.py', '.sqlite', '.db', '.map']);
function walk(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = projectPath(join(folder, entry.name));
    assert.ok(!lstatSync(path).isSymbolicLink(), `Release contains a link: ${entry.name}`);
    assert.ok(!['android', '.cache', '.git', '.env'].includes(entry.name) && !entry.name.startsWith('.env.'), `Unexpected release entry: ${entry.name}`);
    if (entry.isDirectory()) walk(path);
    else {
      assert.ok(!forbidden.has(extname(path)), `Unexpected release file: ${relative(root, path)}`);
      files++; bytes += statSync(path).size;
      if (extname(path) === '.wav') audio++;
      if (extname(path) === '.js') scripts++;
    }
  }
}
walk(output);
assert.ok(scripts > 0 && audio >= 556, 'Release is missing JavaScript or the complete narration pack.');
console.log(JSON.stringify({ version: pkg.version, directory: hosting.outputDirectory, files, audioFiles: audio, sizeMiB: Number((bytes / 1048576).toFixed(2)), modelWeights: 0 }, null, 2));
