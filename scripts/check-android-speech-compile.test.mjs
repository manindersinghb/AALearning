import assert from 'node:assert/strict';
import test from 'node:test';
import { assessPreflight, runPreflight } from './check-android-speech-compile.mjs';

const safe = { disabledConfig: true, enabledConfig: false, nativeFlagOff: true, autolinked: false, sdkPresent: true, jdkPresent: true, wrapperPresent: true };

test('complete local inventory with the pilot disabled has no inventory blockers', () => {
  assert.deepEqual(assessPreflight(safe), []);
});

test('any potentially active pilot state fails closed', () => {
  for (const override of [{ disabledConfig: false }, { enabledConfig: true }, { nativeFlagOff: false }, { autolinked: true }, { autolinked: undefined }]) {
    assert.match(assessPreflight({ ...safe, ...override })[0], /disabled and absent/);
  }
});

test('toolchain blockers are reported independently', () => {
  const list = assessPreflight({ ...safe, sdkPresent: false, jdkPresent: false, wrapperPresent: false });
  assert.equal(list.length, 3);
  assert.match(list[0], /android\.jar/);
  assert.match(list[1], /JDK/);
  assert.match(list[2], /Gradle wrapper/);
});

test('current checkout resolves real Android autolinking but never claims native verification', () => {
  const report = runPreflight();
  assert.ok(report.compileSdk >= 33);
  assert.equal(report.checks.autolinked, false);
  assert.equal(report.checks.nativeFlagOff, true);
  assert.equal(report.kotlinCompiled, false);
  assert.equal(report.deviceVerified, false);
});
