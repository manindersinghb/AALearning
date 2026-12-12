// Compile-only workspace: no device installation, app data, microphone or speech activation.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root, projectPath } from './check-boundary.mjs';

const qa = '.cache/android-qa';
const tools = '.cache/android-toolchain';
const moduleSource = 'modules/aa-offline-speech';
const wrapperUrl = 'distributionUrl=https\\://services.gradle.org/distributions/gradle-9.4.1-bin.zip';
export const qaApplicationId = 'family.aalearning.adultqa';
export function verifyWrapper(properties, checksum) {
  if (!/^[a-f0-9]{64}$/.test(checksum) || !properties.split(/\r?\n/).includes(wrapperUrl) ||
    !properties.split(/\r?\n/).includes(`distributionSha256Sum=${checksum}`)) throw new Error('Expected checksum-pinned official Gradle 9.4.1 wrapper.');
}
export function localPath(input) {
  if (input.split(/[\\/]/).includes('..')) throw new Error('Parent segments are not accepted.');
  return projectPath(input);
}
const read = path => readFileSync(localPath(path), 'utf8');
const write = (path, data) => {
  const full = localPath(path);
  mkdirSync(localPath(dirname(full)), { recursive: true });
  writeFileSync(full, data);
};
function assertPilotDisabled() {
  if (existsSync(localPath(`${moduleSource}/expo-module.config.json`))) throw new Error('Family module must remain unlinked.');
  const source = read(`${moduleSource}/android/src/main/java/expo/modules/aaofflinespeech/AaOfflineSpeechModule.kt`);
  if (!/^private const val PILOT_ENABLED = false$/m.test(source)) throw new Error('Speech pilot must stay disabled.');
}
function assertQaDisabled(generated = true) {
  if (JSON.parse(read(`${qa}/package.json`)).name !== 'aa-learning-adult-compile-qa') throw new Error('Unexpected QA package.');
  const entry = `${qa}/modules/aa-offline-speech/android/src/main/java/expo/modules/aaofflinespeech/AaOfflineSpeechModule.kt`;
  if (!/^private const val PILOT_ENABLED = false$/m.test(read(entry))) throw new Error('QA speech pilot must stay disabled.');
  if (JSON.parse(read(`${qa}/app.json`)).expo.android.package !== qaApplicationId) throw new Error('Unexpected QA application ID.');
  if (generated && !read(`${qa}/android/app/build.gradle`).includes(`applicationId '${qaApplicationId}'`)) throw new Error('Generated application ID differs from QA config.');
  verifyCopiedSource(`${moduleSource}/android`, `${qa}/modules/aa-offline-speech/android`);
}
export function verifyCopiedSource(from, to) {
  for (const entry of readdirSync(localPath(from), { withFileTypes: true })) {
    if (['build', '.gradle'].includes(entry.name)) continue;
    const source = join(from, entry.name), copy = join(to, entry.name);
    if (entry.isSymbolicLink()) throw new Error('No links in QA source.');
    if (entry.isDirectory()) verifyCopiedSource(source, copy);
    else if (!existsSync(localPath(copy)) || !readFileSync(localPath(source)).equals(readFileSync(localPath(copy)))) throw new Error(`Stale QA source: ${entry.name}. Run prepare again.`);
  }
}
function copyTree(from, to) {
  for (const entry of readdirSync(localPath(from), { withFileTypes: true })) {
    if (['build', '.gradle'].includes(entry.name)) continue;
    const src = localPath(join(from, entry.name));
    const dest = localPath(join(to, entry.name));
    if (entry.isSymbolicLink()) throw new Error('No links in QA source copy.');
    if (entry.isDirectory()) copyTree(src, dest);
    else write(dest, readFileSync(src));
  }
}
export function prepare() {
  assertPilotDisabled();
  const packageFile = `${qa}/package.json`;
  if (existsSync(localPath(packageFile))) {
    const current = JSON.parse(read(packageFile));
    if (current.name !== 'aa-learning-adult-compile-qa') throw new Error('Unexpected existing QA workspace.');
  }
  const deps = JSON.parse(read('package.json')).dependencies;
  write(packageFile, JSON.stringify({ name: 'aa-learning-adult-compile-qa', version: '0.0.0', private: true,
    main: 'index.js', dependencies: { expo: deps.expo, react: deps.react, 'react-native': deps['react-native'] },
    expo: { autolinking: { nativeModulesDir: './modules', searchPaths: [] } },
  }, null, 2));
  write(`${qa}/app.json`, JSON.stringify({ expo: { name: 'AA Learning Adult Compile QA', slug: 'aa-learning-adult-compile-qa', version: '0.0.0',
    android: { package: qaApplicationId, allowBackup: false, blockedPermissions: ['android.permission.RECORD_AUDIO'] },
  } }, null, 2));
  write(`${qa}/index.js`, "import { registerRootComponent } from 'expo';\nimport React from 'react';\nimport { Text } from 'react-native';\nfunction App() { return React.createElement(Text, null, 'Compile-only QA. Speech disabled.'); }\nregisterRootComponent(App);\n");
  copyTree(`${moduleSource}/android`, `${qa}/modules/aa-offline-speech/android`);
  write(`${qa}/modules/aa-offline-speech/expo-module.config.json`, read(`${moduleSource}/expo-module.config.json.disabled`));
  write(`${qa}/source-receipt.json`, JSON.stringify({ source: moduleSource, pilotEnabled: false, applicationId: qaApplicationId,
    copiedAt: new Date().toISOString(), kotlinSha256: createHash('sha256').update(read(`${moduleSource}/android/src/main/java/expo/modules/aaofflinespeech/AaOfflineSpeechModule.kt`)).digest('hex'),
  }, null, 2));
}
export function environment(jdkPath) {
  const paths = Object.fromEntries(['tmp', 'user', 'android-user', 'gradle', 'expo', 'npm', 'appdata', 'localappdata'].map(name => [name, localPath(`${tools}/${name}`)]));
  for (const path of Object.values(paths)) mkdirSync(path, { recursive: true });
  const env = { ...process.env, TEMP: paths.tmp, TMP: paths.tmp, TMPDIR: paths.tmp,
    EXPO_HOME: paths.expo, EXPO_NO_TELEMETRY: '1', CI: '1', npm_config_cache: paths.npm,
    XDG_CACHE_HOME: localPath(tools), APPDATA: paths.appdata, LOCALAPPDATA: paths.localappdata,
    ANDROID_HOME: localPath(`${tools}/sdk`), ANDROID_SDK_ROOT: localPath(`${tools}/sdk`),
    ANDROID_USER_HOME: paths['android-user'],
    GRADLE_USER_HOME: paths.gradle, JAVA_TOOL_OPTIONS: `-Duser.home="${paths.user}" -Djava.io.tmpdir="${paths.tmp}"`,
  };
  // These deprecated alternatives use different path semantics and conflict even
  // when their string values equal ANDROID_USER_HOME. Do not inherit them.
  delete env.ANDROID_PREFS_ROOT;
  delete env.ANDROID_SDK_HOME;
  if (jdkPath) {
    env.JAVA_HOME = localPath(jdkPath);
    env.PATH = `${join(env.JAVA_HOME, 'bin')};${process.env.PATH}`;
  }
  return env;
}
async function run(command, args, cwd, env) {
  const code = await new Promise((done, reject) => {
    const child = spawn(command, args, { cwd: localPath(cwd), env, stdio: 'inherit', windowsHide: true });
    child.on('error', reject); child.on('exit', value => done(value ?? 1));
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal));
  });
  assertPilotDisabled();
  if (code) process.exitCode = code;
}
async function main() {
  const mode = process.argv[2];
  assertPilotDisabled();
  if (mode === 'prepare') { prepare(); console.log(`Prepared ${localPath(qa)}; ${qaApplicationId}; pilot false.`); return; }
  const installationFile = `${tools}/installation.json`;
  const installation = existsSync(localPath(installationFile)) ? JSON.parse(read(installationFile)) : {};
  const env = environment(installation.jdk);
  if (mode === 'prebuild') {
    assertQaDisabled(false);
    await run(process.execPath, [localPath('node_modules/expo/bin/cli'), 'prebuild', '--platform', 'android', '--no-install'], qa, env);
    if (!process.exitCode) {
      // The approved SDK36 compile is deliberately narrower than RN's SDK37 defaults.
      // Never auto-download a different SDK/Java toolchain while evaluating the build.
      const properties = `${qa}/android/gradle.properties`;
      const marker = '# Isolated SDK36 compile checks';
      if (!read(properties).includes(marker)) write(properties, read(properties) + `\n${marker}\nandroid.compileSdkVersion=36\nandroid.buildToolsVersion=36.0.0\nandroid.builder.sdkDownload=false\norg.gradle.java.installations.auto-download=false\norg.gradle.java.installations.auto-detect=false\norg.gradle.java.installations.paths=${env.JAVA_HOME?.replaceAll('\\', '/') ?? ''}\nkotlin.compiler.execution.strategy=in-process\n`);
      const checksumFile = `${tools}/downloads/gradle-9.4.1.sha256`;
      if (existsSync(localPath(checksumFile))) {
        const wrapperFile = `${qa}/android/gradle/wrapper/gradle-wrapper.properties`;
        const current = read(wrapperFile), checksum = read(checksumFile).trim();
        if (!current.includes('distributionSha256Sum=')) {
          const pinned = `${current}\ndistributionSha256Sum=${checksum}\n`;
          verifyWrapper(pinned, checksum); write(wrapperFile, pinned);
        }
      }
    }
  } else if (mode === 'gradle') {
    assertQaDisabled();
    if (!installation.jdk) throw new Error('Verified local JDK required.');
    const properties = read(`${qa}/android/gradle/wrapper/gradle-wrapper.properties`);
    verifyWrapper(properties, read(`${tools}/downloads/gradle-9.4.1.sha256`).trim());
    const tasks = process.argv.slice(3);
    const allowed = ['--version', 'projects', ':aa-offline-speech:compileDebugKotlin', ':aa-offline-speech:compileDebugJavaWithJavac'];
    if (!tasks.length || tasks.some(task => !allowed.includes(task))) throw new Error('Only inventory and module compiler tasks are allowed.');
    // Invoke the wrapper directly with Java rather than a Windows shell.
    await run(join(env.JAVA_HOME, 'bin/java.exe'), ['-cp', localPath(`${qa}/android/gradle/wrapper/gradle-wrapper.jar`), 'org.gradle.wrapper.GradleWrapperMain',
      ...tasks, '--no-daemon', '--console=plain', '--stacktrace', '--max-workers=2', '-Dorg.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=1024m', '-Dorg.gradle.java.installations.auto-download=false',
      '-Dorg.gradle.java.installations.auto-detect=false', `-Dorg.gradle.java.installations.paths=${env.JAVA_HOME}`,
      '-Pkotlin.compiler.execution.strategy=in-process'], `${qa}/android`, env);
    assertQaDisabled();
  } else throw new Error('Use prepare, prebuild or gradle.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
