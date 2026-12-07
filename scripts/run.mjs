import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, projectPath } from './check-boundary.mjs';

process.chdir(root);
for (const folder of ['tmp', 'expo', 'metro']) mkdirSync(projectPath(join('.cache', folder)), { recursive: true });
const env = {
  ...process.env,
  TEMP: join(root, '.cache', 'tmp'), TMP: join(root, '.cache', 'tmp'),
  TMPDIR: join(root, '.cache', 'tmp'), EXPO_HOME: join(root, '.cache', 'expo'),
  XDG_CACHE_HOME: join(root, '.cache'), npm_config_cache: join(root, '.cache', 'npm'),
  EXPO_NO_TELEMETRY: '1', EXPO_NO_REDIRECT_PAGE: '1',
};
const mode = process.argv[2] ?? 'start';
const commands = {
  preview: [],
  start: ['start'], web: ['start', '--web', '--port', '8081'],
  phone: ['start', '--go', '--lan', '--port', '8082'],
  android: ['start', '--android'], build: ['export', '--platform', 'web', '--output-dir', 'dist/web'],
  buildAndroid: ['export', '--platform', 'android', '--output-dir', 'dist/android'],
};
if (!commands[mode]) throw new Error('Use start, web, phone, android, build, buildAndroid or preview.');
const args = [...commands[mode], ...process.argv.slice(3)];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--output-dir') {
    if (!args[i + 1]) throw new Error('--output-dir requires a project path.');
    projectPath(args[++i]);
  } else if (args[i].startsWith('--output-dir=')) projectPath(args[i].slice('--output-dir='.length));
}
const entry = mode === 'preview' ? projectPath('scripts/preview-web.mjs') : join(root, 'node_modules', 'expo', 'bin', 'cli');
const child = spawn(process.execPath, [entry, ...args], { cwd: root, env, stdio: 'inherit' });
child.on('exit', code => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
