import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { localPath, environment, verifyCopiedSource, verifyWrapper } from './run-android-qa.mjs';
import { root } from './check-boundary.mjs';

test('QA paths reject parent segments and absolute paths outside the checkout', () => {
  for (const path of ['../outside', '.cache/../app', resolve(root, '..', 'outside')]) assert.throws(() => localPath(path));
  assert.ok(localPath('.cache/android-qa').startsWith(root));
});
test('child caches and temporary files stay local without changing the parent environment', () => {
  const before = { ...process.env };
  const env = environment('.cache/android-toolchain/jdk');
  for (const key of ['TEMP', 'TMP', 'TMPDIR', 'EXPO_HOME', 'npm_config_cache', 'ANDROID_HOME', 'ANDROID_USER_HOME', 'GRADLE_USER_HOME', 'APPDATA', 'LOCALAPPDATA', 'JAVA_HOME']) assert.ok(env[key].startsWith(root), key);
  assert.match(env.JAVA_TOOL_OPTIONS, /-Duser.home=/);
  assert.equal(env.ANDROID_PREFS_ROOT, undefined);
  assert.equal(env.ANDROID_SDK_HOME, undefined);
  assert.equal(env.HOME, before.HOME);
  const changedKeys = [...new Set([...Object.keys(process.env), ...Object.keys(before)])].filter(key => process.env[key] !== before[key]);
  assert.deepEqual(changedKeys, []);
});
test('current Java and Kotlin copies are required; stale or missing files fail closed', () => {
  const parent = localPath('.cache/android-runner-tests'); mkdirSync(parent, { recursive: true });
  const base = mkdtempSync(join(parent, 'source-'));
  const source = join(base, 'source'), copy = join(base, 'copy');
  mkdirSync(source); mkdirSync(copy);
  writeFileSync(join(source, 'Guard.java'), 'class Guard {}');
  writeFileSync(join(source, 'Module.kt'), 'private const val PILOT_ENABLED = false');
  assert.throws(() => verifyCopiedSource(source, copy), /Stale QA source/);
  writeFileSync(join(copy, 'Guard.java'), 'class Guard {}');
  writeFileSync(join(copy, 'Module.kt'), 'private const val PILOT_ENABLED = false');
  assert.doesNotThrow(() => verifyCopiedSource(source, copy));
  writeFileSync(join(source, 'Guard.java'), 'class Guard { boolean canceled; }');
  assert.throws(() => verifyCopiedSource(source, copy), /Stale QA source: Guard.java/);
});
test('wrapper verification rejects changed hosts, versions, missing or changed checksums', () => {
  const sha = 'a'.repeat(64);
  const properties = `distributionUrl=https\\://services.gradle.org/distributions/gradle-9.4.1-bin.zip\ndistributionSha256Sum=${sha}\n`;
  assert.doesNotThrow(() => verifyWrapper(properties, sha));
  for (const modified of [properties.replace('services.gradle.org', 'example.invalid'), properties.replace('9.4.1', '9.4.2'), properties.replace(`distributionSha256Sum=${sha}`, ''), properties.replace(sha, 'b'.repeat(64))]) assert.throws(() => verifyWrapper(modified, sha), /checksum-pinned/);
});
