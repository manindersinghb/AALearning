import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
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
const previewDirectory = process.argv[2] ?? hosting.outputDirectory;
assert.match(previewDirectory, /^dist\/(web|qa-six-voices-[\w-]+)$/, 'Use the release or a dedicated voice QA export.');
const output = projectPath(previewDirectory);
const bank = json('assets/audio/guide-bank/full.json');
const expected = new Set(Object.values(bank.entries).flatMap(cues => Object.values(cues).map(clip => clip.sha256)));
assert.equal(expected.size, bank.unique_files, 'Voice bank hash inventory is incomplete.');
const packaged = new Set();
const expectedWav = new Set();
for (const module of ['src/data/content.ts', 'src/data/generatedNarration.ts', 'src/data/generatedTutorNarration.ts', 'src/data/chaseVoice.ts']) {
  const source = projectPath(module);
  for (const match of readFileSync(source, 'utf8').matchAll(/require\(['"]([^'"]+\.wav)['"]\)/g)) {
    const clip = projectPath(resolve(dirname(source), match[1]));
    expectedWav.add(createHash('sha256').update(readFileSync(clip)).digest('hex'));
  }
}
assert.ok(expectedWav.size >= 556, 'Fallback source inventory is incomplete.');
const packagedWav = new Set();
assert.ok(!readdirSync(output).includes('node_modules'), 'Dependency sources must not be published.');
assert.ok(readFileSync(projectPath(join(output, 'index.html')), 'utf8').includes('<html'), 'Build the web release first.');
let files = 0, bytes = 0, wav = 0, mp3 = 0, scripts = 0;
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
      if (extname(path) === '.wav') { wav++; packagedWav.add(createHash('sha256').update(readFileSync(path)).digest('hex')); }
      if (extname(path) === '.mp3') { mp3++; packaged.add(createHash('sha256').update(readFileSync(path)).digest('hex')); }
      if (extname(path) === '.js') scripts++;
    }
  }
}
walk(output);
assert.ok(scripts > 0, 'Release is missing JavaScript.');
assert.ok([...expectedWav].every(hash => packagedWav.has(hash)), 'Release is missing a referenced fallback or original comparison clip.');
assert.ok([...expected].every(hash => packaged.has(hash)), 'Release is missing approved guide clips.');
console.log(JSON.stringify({ version: pkg.version, directory: previewDirectory, files, audioFiles: wav + mp3, wav, mp3, approvedVoiceClips: expected.size, verifiedFallbackClips: expectedWav.size, sizeMiB: Number((bytes / 1048576).toFixed(2)), modelWeights: 0 }, null, 2));
