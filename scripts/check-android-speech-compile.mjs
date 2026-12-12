import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root, projectPath } from './check-boundary.mjs';

const pilot = 'modules/aa-offline-speech';
const classifier = 'expo.modules.aaofflinespeech.AaOfflineSpeechModule';

export function assessPreflight({ disabledConfig, enabledConfig, nativeFlagOff, autolinked, sdkPresent, jdkPresent, wrapperPresent }) {
  const blockers = [];
  if (!disabledConfig || enabledConfig || !nativeFlagOff || autolinked !== false) blockers.push('The existing checkout must keep the speech module disabled and absent from Android autolinking.');
  if (!sdkPresent) blockers.push('No configured Android SDK with the framework default compile platform android.jar was found.');
  if (!jdkPresent) blockers.push('JAVA_HOME does not identify a JDK 17+ with a Java compiler.');
  if (!wrapperPresent) blockers.push('No generated Android Gradle wrapper is present in this checkout.');
  return blockers;
}

const read = path => readFileSync(projectPath(path), 'utf8');
const has = path => existsSync(projectPath(path));

export function runPreflight(env = process.env) {
  // Expo's generated root uses the RN version catalog; the older Expo module
  // fallback can be lower and is not proof of a compatible app compile platform.
  const catalog = read('node_modules/react-native/gradle/libs.versions.toml');
  const compileSdk = catalog.match(/^compileSdk\s*=\s*"(\d+)"/m)?.[1];
  if (!compileSdk) throw new Error('Cannot determine the installed React Native compileSdk default.');
  const sdkCandidates = [env.ANDROID_HOME, env.ANDROID_SDK_ROOT, env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Android', 'Sdk'), env.HOME && join(env.HOME, 'Android', 'Sdk'), env.HOME && join(env.HOME, 'Library', 'Android', 'sdk')];
  const sdkPresent = sdkCandidates.some(candidate => candidate && existsSync(join(candidate, 'platforms', `android-${compileSdk}`, 'android.jar')));
  const isWindows = process.platform === 'win32';
  const jdk = env.JAVA_HOME;
  const release = jdk && join(jdk, 'release');
  const major = release && existsSync(release) ? Number(readFileSync(release, 'utf8').match(/^JAVA_VERSION="(\d+)/m)?.[1]) : 0;
  const jdkPresent = Boolean(major >= 17 && existsSync(join(jdk, 'bin', isWindows ? 'javac.exe' : 'javac')));
  const disabledConfig = has(`${pilot}/expo-module.config.json.disabled`);
  const enabledConfig = has(`${pilot}/expo-module.config.json`);
  const nativeFlagOff = /^\s*private const val PILOT_ENABLED\s*=\s*false\s*$/m.test(read(`${pilot}/android/src/main/java/expo/modules/aaofflinespeech/AaOfflineSpeechModule.kt`));
  const result = spawnSync(process.execPath, [projectPath('node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'), 'resolve', '--platform', 'android', '--json'], { cwd: root, env: { ...env, EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' }, encoding: 'utf8', windowsHide: true, timeout: 15000 });
  if (result.error || result.status !== 0) throw new Error('Could not resolve local Android autolinking.');
  const { modules } = JSON.parse(result.stdout);
  if (!Array.isArray(modules)) throw new Error('Unexpected Android autolinking report.');
  const autolinked = modules.some(entry => entry.packageName === 'aa-offline-speech' || entry.projects?.some(project => project.modules?.some(module => module.classifier === classifier)));
  const wrapperPresent = has(isWindows ? 'android/gradlew.bat' : 'android/gradlew') && has('android/gradle/wrapper/gradle-wrapper.properties') && has('android/gradle/wrapper/gradle-wrapper.jar');
  const checks = { disabledConfig, enabledConfig, nativeFlagOff, autolinked, sdkPresent, jdkPresent, wrapperPresent };
  return { compileSdk: Number(compileSdk), checks, blockers: assessPreflight(checks), kotlinCompiled: false, deviceVerified: false, scope: 'Read-only inventory of root app defaults. Isolated QA SDK overrides are separate evidence. Does not verify Gradle caches, dependency compatibility, or a linked build.' };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const report = runPreflight();
    console.log(JSON.stringify(report, null, 2));
    if (report.blockers.length) process.exitCode = 1;
  } catch (error) {
    console.error(`Android speech compile preflight failed: ${error.message}`);
    process.exitCode = 1;
  }
}
