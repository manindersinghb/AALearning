import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import expoXml from '@expo/config-plugins/build/utils/XML.js';
import { projectPath } from './check-boundary.mjs';

const expoRequire = createRequire(import.meta.resolve('@expo/config-plugins/build/utils/XML.js'));
const xmlRequire = createRequire(expoRequire.resolve('xml2js'));
const sax = xmlRequire('sax');
const android = 'http://schemas.android.com/apk/res/android';
const fields = ['manifest', 'legacyRules', 'modernRules'];
const domains = new Set(['root', 'file', 'database', 'sharedpref', 'external',
  'device_root', 'device_file', 'device_database', 'device_sharedpref']);
const limit = 2_000_000;
function check(condition, message) {
  if (!condition) throw new Error(message);
}
function map(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function exact(node, keys) {
  return map(node) && Object.keys(node).length === keys.length &&
    keys.every(key => Object.hasOwn(node, key));
}

// xml2js returns the first completed root and collapses duplicates. Check the
// entire document before interpreting the parsed structure as release evidence.
function checkDocument(xml) {
  const parser = sax.parser(true, { xmlns: true });
  let depth = 0;
  let roots = 0;
  let attrs = new Set();
  parser.onopentagstart = () => { attrs = new Set(); };
  parser.onattribute = ({ uri, local }) => {
    const name = `${uri || ''}\0${local}`;
    if (attrs.has(name)) throw new Error('Duplicate XML attribute.');
    attrs.add(name);
  };
  parser.onopentag = () => { if (depth++ === 0) roots++; };
  parser.onclosetag = () => { depth--; };
  parser.ontext = value => { if (depth === 0 && value.trim()) throw new Error('Text outside XML root.'); };
  parser.write(xml).close();
  if (roots !== 1 || depth !== 0) throw new Error('Expected exactly one XML root.');
}

async function parse(xml, name, root) {
  check(typeof xml === 'string' && xml.length <= limit, `${name}: expected bounded XML text.`);
  check(!/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml), `${name}: DTD and entity declarations are not allowed.`);
  let tree;
  try {
    checkDocument(xml);
    tree = await expoXml.parseXMLAsync(xml);
  }
  catch { throw new Error(`${name}: invalid decoded XML.`); }
  check(exact(tree, [root]), `${name}: expected <${root}>.`);
  return tree[root];
}

function validateExcludes(node, label) {
  check(exact(node, ['exclude']) && Array.isArray(node.exclude) &&
    node.exclude.length === domains.size, `${label}: expected only the nine root exclusions.`);
  const seen = new Set();
  for (const entry of node.exclude) {
    check(exact(entry, ['$']) && exact(entry.$, ['domain', 'path']) &&
      domains.has(entry.$.domain) && entry.$.path === '.' && !seen.has(entry.$.domain),
    `${label}: invalid, partial or duplicate root exclusion.`);
    seen.add(entry.$.domain);
  }
}

export async function verifyBackupEvidence(evidence, expectedApplicationId) {
  check(typeof expectedApplicationId === 'string' &&
    /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(expectedApplicationId),
  'Expected an explicit Android application ID.');
  check(exact(evidence, fields), 'Expected exactly manifest, legacyRules, and modernRules XML strings.');

  const manifest = await parse(evidence.manifest, 'Manifest', 'manifest');
  check(manifest?.$?.package === expectedApplicationId &&
    manifest.$['xmlns:android'] === android, 'Manifest: application ID or Android namespace mismatch.');
  check(Array.isArray(manifest.application) && manifest.application.length === 1,
    'Manifest: expected one application element.');
  const attrs = manifest.application[0]?.$;
  check(map(attrs) && !(attrs.xmlns ?? manifest.$.xmlns) &&
    (!Object.hasOwn(attrs, 'xmlns:android') || attrs['xmlns:android'] === android),
    'Manifest: missing application attributes or changed Android namespace.');
  check(![...Object.keys(manifest.$), ...Object.keys(attrs)].some(key =>
    key.startsWith('xmlns:') && key !== 'xmlns:android' &&
    (attrs[key] ?? manifest.$[key]) === android), 'Manifest: use only the android prefix for Android policy attributes.');
  check(!Object.keys(attrs).some(key => /(?:^|:)backupAgent$/.test(key)),
    'Manifest: custom backup agent is not supported.');
  check(attrs['android:allowBackup'] === 'false' &&
    attrs['android:fullBackupContent'] === '@xml/aa_no_user_data_backup' &&
    attrs['android:dataExtractionRules'] === '@xml/aa_no_user_data_extraction',
  'Manifest: backup must be disabled and both expected symbolic XML references must be present.');

  validateExcludes(await parse(evidence.legacyRules, 'Legacy rules', 'full-backup-content'), 'Legacy rules');
  const modern = await parse(evidence.modernRules, 'Modern rules', 'data-extraction-rules');
  check(exact(modern, ['cloud-backup', 'device-transfer']),
    'Modern rules: expected only cloud-backup and device-transfer.');
  for (const key of ['cloud-backup', 'device-transfer']) {
    check(Array.isArray(modern[key]) && modern[key].length === 1, `Modern rules: expected one ${key} block.`);
    validateExcludes(modern[key][0], key);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [source, applicationId, ...extra] = process.argv.slice(2);
    check(source && applicationId && extra.length === 0 && !isAbsolute(source),
      'Usage: node scripts/verify-android-backup-evidence.mjs <checkout-relative-evidence.json> <expectedApplicationId>');
    const path = projectPath(source);
    const info = statSync(path);
    check(info.isFile() && info.size <= limit, 'Evidence must be a bounded checkout-local JSON file.');
    await verifyBackupEvidence(JSON.parse(readFileSync(path, 'utf8')), applicationId);
    console.log('Supplied decoded XML matches Android backup policy. APK provenance, speech packaging, and device behavior were not verified.');
  } catch (error) {
    console.error(`Android backup evidence rejected: ${error.message}`);
    process.exitCode = 1;
  }
}
