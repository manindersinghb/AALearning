const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const legacyName = 'aa_no_user_data_backup';
const modernName = 'aa_no_user_data_extraction';
const domains = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'];
const excludes = indent => domains.map(domain => `${indent}<exclude domain="${domain}" path="." />`).join('\n');
const xml = '<?xml version="1.0" encoding="utf-8"?>\n';
const legacy = `${xml}<full-backup-content>\n${excludes('    ')}\n</full-backup-content>\n`;
// Android 16 QPR2 cross-platform transfer is explicit opt-in; do not register a counterpart.
const modern = `${xml}<data-extraction-rules>
    <cloud-backup>
${excludes('        ')}
    </cloud-backup>
    <device-transfer>
${excludes('        ')}
    </device-transfer>
</data-extraction-rules>
`;

function lstat(target) {
  try { return fs.lstatSync(target); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
}

function writeRules({ projectRoot, platformProjectRoot }) {
  const root = fs.realpathSync(projectRoot);
  if (path.relative(path.resolve(projectRoot, 'android'), path.resolve(platformProjectRoot)) !== '') {
    throw new Error('Expected the project-local Android folder for backup rules.');
  }
  let dir = root;
  for (const component of ['android', 'app', 'src', 'main', 'res', 'xml']) {
    dir = path.join(dir, component);
    const entry = lstat(dir);
    if (!entry) fs.mkdirSync(dir);
    else if (entry.isSymbolicLink() || !entry.isDirectory() || path.relative(dir, fs.realpathSync(dir)) !== '') {
      throw new Error('Backup rules cannot be written through a link or non-directory.');
    }
  }
  for (const [name, contents] of [[legacyName, legacy], [modernName, modern]]) {
    const target = path.join(dir, `${name}.xml`);
    const entry = lstat(target);
    if (!entry) fs.writeFileSync(target, contents, { encoding: 'utf8', flag: 'wx' });
    else if (entry.isSymbolicLink() || !entry.isFile() || fs.readFileSync(target, 'utf8') !== contents) {
      throw new Error(`Refusing to overwrite existing Android backup resource ${name}.xml.`);
    }
  }
}

module.exports = config => withAndroidManifest(config, config => {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
  if (application.$['android:backupAgent']) throw new Error('A custom Android backup agent must be reviewed before applying this privacy policy.');
  if (!config.modRequest.introspect) writeRules(config.modRequest);
  Object.assign(application.$, {
    'android:allowBackup': 'false',
    'android:fullBackupContent': `@xml/${legacyName}`,
    'android:dataExtractionRules': `@xml/${modernName}`,
  });
  return config;
});
