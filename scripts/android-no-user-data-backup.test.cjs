const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { compileModsAsync, XML } = require('expo/config-plugins');
const withNoBackup = require('./with-android-no-user-data-backup.cjs');
const app = require('../app.json').expo;

const cache = path.join(fs.realpathSync(path.join(__dirname, '..')), '.cache');
const permission = 'android.permission.RECORD_AUDIO';
const domains = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'].sort();
const manifest = attrs => `<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="${permission}"/><application android:name=".MainApplication" android:allowBackup="true" ${attrs}/></manifest>`;

function fixture(attrs = '') {
  assert.equal(path.relative(cache, fs.realpathSync(cache)), '');
  const projectRoot = fs.mkdtempSync(path.join(cache, 'android-backup-rules-qa-'));
  const main = path.join(projectRoot, 'android', 'app', 'src', 'main');
  fs.mkdirSync(main, { recursive: true });
  const manifestPath = path.join(main, 'AndroidManifest.xml');
  fs.writeFileSync(manifestPath, manifest(attrs));
  return { projectRoot, main, manifestPath };
}

async function compile(projectRoot, introspect = false) {
  const config = withNoBackup({ name: app.name, slug: app.slug, android: { ...app.android } });
  assert.deepEqual(Object.keys(config.mods), ['android']);
  await compileModsAsync(config, { projectRoot, platforms: ['android'], introspect });
}

function assertExclusions(rules) {
  assert.deepEqual(rules.exclude.map(node => node.$.domain).sort(), domains);
  assert.ok(rules.exclude.every(node => node.$.path === '.'));
  assert.equal(rules.include, undefined);
}

test('registered Android mod writes exact exclusion references and keeps permissions; rerun is idempotent', async () => {
  assert.ok(app.plugins.includes('./scripts/with-android-no-user-data-backup.cjs'));
  assert.equal(app.android.allowBackup, false);
  assert.deepEqual(app.android.permissions, ['RECORD_AUDIO']);
  const { projectRoot, main, manifestPath } = fixture();
  await compile(projectRoot);
  const read = file => fs.readFileSync(file, 'utf8');
  const manifestText = read(manifestPath);
  const { manifest: data } = await XML.parseXMLAsync(manifestText);
  const legacyPath = path.join(main, 'res/xml/aa_no_user_data_backup.xml');
  const modernPath = path.join(main, 'res/xml/aa_no_user_data_extraction.xml');
  assert.deepEqual(data['uses-permission'], [{ $: { 'android:name': permission } }]);
  assert.deepEqual(data.application[0].$, {
    'android:name': '.MainApplication', 'android:allowBackup': 'false',
    'android:fullBackupContent': '@xml/aa_no_user_data_backup',
    'android:dataExtractionRules': '@xml/aa_no_user_data_extraction',
  });
  const legacy = read(legacyPath);
  const modern = read(modernPath);
  assertExclusions((await XML.parseXMLAsync(legacy))['full-backup-content']);
  const modes = (await XML.parseXMLAsync(modern))['data-extraction-rules'];
  assertExclusions(modes['cloud-backup'][0]);
  assertExclusions(modes['device-transfer'][0]);
  assert.equal(modes['cross-platform-transfer'], undefined);
  await compile(projectRoot);
  assert.deepEqual([read(manifestPath), read(legacyPath), read(modernPath)], [manifestText, legacy, modern]);
});

test('introspection makes no filesystem changes; a custom backup agent fails closed', async () => {
  const clean = fixture();
  await compile(clean.projectRoot, true);
  assert.equal(fs.existsSync(path.join(clean.main, 'res')), false);
  assert.equal(fs.readFileSync(clean.manifestPath, 'utf8'), manifest(''));
  const custom = fixture('android:backupAgent=".OtherAgent"');
  await assert.rejects(compile(custom.projectRoot), /custom Android backup agent/);
  assert.equal(fs.existsSync(path.join(custom.main, 'res')), false);
});

test('an XML directory junction or conflicting existing rule is not overwritten', async () => {
  const link = fixture();
  const sentinel = fs.mkdtempSync(path.join(cache, 'android-backup-link-target-'));
  fs.mkdirSync(path.join(link.main, 'res'));
  fs.symlinkSync(sentinel, path.join(link.main, 'res/xml'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(compile(link.projectRoot), /link or non-directory/);
  assert.deepEqual(fs.readdirSync(sentinel), []);
  const conflict = fixture();
  const dir = path.join(conflict.main, 'res/xml');
  fs.mkdirSync(dir, { recursive: true });
  const existing = path.join(dir, 'aa_no_user_data_backup.xml');
  fs.writeFileSync(existing, 'untouched');
  await assert.rejects(compile(conflict.projectRoot), /Refusing to overwrite/);
  assert.equal(fs.readFileSync(existing, 'utf8'), 'untouched');
});
