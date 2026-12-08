import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyBackupEvidence } from './verify-android-backup-evidence.mjs';

const id = 'family.aalearning.app';
const exclusions = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file',
  'device_database', 'device_sharedpref'].map(domain => `<exclude domain="${domain}" path="." />`).join('');
const good = {
  manifest: '<?xml version="1.0"?><manifest xmlns:android="http://schemas.android.com/apk/res/android" package="family.aalearning.app"><uses-permission android:name="android.permission.RECORD_AUDIO"/><application android:allowBackup="false" android:fullBackupContent="@xml/aa_no_user_data_backup" android:dataExtractionRules="@xml/aa_no_user_data_extraction"/></manifest>',
  legacyRules: `<full-backup-content>${exclusions}</full-backup-content>`,
  modernRules: `<data-extraction-rules><cloud-backup>${exclusions}</cloud-backup><device-transfer>${exclusions}</device-transfer></data-extraction-rules>`,
};

test('accepts only supplied XML policy with correct package and both transfer blocks', async () => {
  await verifyBackupEvidence(good, id);
  await assert.rejects(verifyBackupEvidence(good, 'family.unrelated.app'), /application ID/);
  await assert.rejects(verifyBackupEvidence(good, undefined), /explicit/);
});

for (const [name, field, original, changed, error] of [
  ['enabled backup', 'manifest', 'allowBackup="false"', 'allowBackup="true"', /symbolic XML/],
  ['numeric resource', 'manifest', '@xml/aa_no_user_data_backup', '0x7f120001', /symbolic XML/],
  ['wrong namespace', 'manifest', '/apk/res/android', '/apk/res/other', /namespace/],
  ['duplicate manifest attribute', 'manifest', 'allowBackup="false"', 'allowBackup="true" android:allowBackup="false"', /invalid decoded XML/],
  ['trailing second root', 'legacyRules', '</full-backup-content>', '</full-backup-content><full-backup-content/>', /invalid decoded XML/],
  ['custom agent', 'manifest', '<application ', '<application android:backupAgent=".Other" ', /backup agent/],
  ['aliased namespace', 'manifest', '<application ', '<application xmlns:alias="http://schemas.android.com/apk/res/android" ', /android prefix/],
  ['partial file exclusion', 'legacyRules', 'domain="file" path="."', 'domain="file" path="SQLite"', /partial/],
  ['duplicate domain', 'legacyRules', 'domain="file"', 'domain="root"', /duplicate/],
  ['include', 'modernRules', '<cloud-backup>', '<cloud-backup><include domain="file" path="."/>', /only the nine/],
  ['no device transfer', 'modernRules', `<device-transfer>${exclusions}</device-transfer>`, '', /device-transfer/],
  ['cross-platform config', 'modernRules', '</data-extraction-rules>', '<cross-platform-transfer platform="ios"/></data-extraction-rules>', /only cloud-backup/],
  ['unexpected attribute', 'modernRules', 'path="."', 'path="." requireFlags="deviceToDeviceTransfer"', /invalid/],
  ['unexpected block attribute', 'modernRules', '<cloud-backup>', '<cloud-backup disableIfNoEncryptionCapabilities="true">', /only the nine/],
  ['DTD', 'legacyRules', '<full-backup-content>', '<!DOCTYPE full-backup-content><full-backup-content>', /DTD/],
]) {
  test(`rejects ${name}`, async () => {
    assert.notEqual(original, changed);
    assert.ok(good[field].includes(original));
    await assert.rejects(verifyBackupEvidence({ ...good, [field]: good[field].replace(original, changed) }, id), error);
  });
}
