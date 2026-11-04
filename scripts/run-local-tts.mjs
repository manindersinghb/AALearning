import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { projectPath, root } from './check-boundary.mjs';

const python = projectPath(process.platform === 'win32' ? '.cache/tts/venv/Scripts/python.exe' : '.cache/tts/venv/bin/python');
if (!existsSync(python)) throw new Error('Set up the project-local TTS environment as described in docs/NARRATION_PLAN.md.');
const temporary = projectPath('.cache/tts/tmp');
mkdirSync(temporary, { recursive: true });
const env = { ...process.env, TEMP: temporary, TMP: temporary, TMPDIR: temporary, PIP_CACHE_DIR: projectPath('.cache/pip'), PYTHONPYCACHEPREFIX: projectPath('.cache/tts/pycache'), XDG_CACHE_HOME: projectPath('.cache/tts/cache') };
const child = spawn(python, [projectPath('scripts/generate-local-audio.py'), ...process.argv.slice(2)], { cwd: root, env, stdio: 'inherit' });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
