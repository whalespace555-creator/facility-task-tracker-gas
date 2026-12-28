/**
 * Update every organization's Apps Script project from one copy of the code.
 *
 * First time:
 *   npm install
 *   copy orgs.example.json to orgs.json and fill it in
 *   npx clasp login --user <org key>      (once per organization, with the account that owns its script)
 *
 * Every update:
 *   node update-orgs.mjs                          preview only, changes nothing
 *   node update-orgs.mjs --only spc --apply       update one organization
 *   node update-orgs.mjs --apply                  update all of them
 *   node update-orgs.mjs --only spc --from backups/spc/<time>/live --apply      go back to a backup
 *
 * Each organization keeps its own photo folder name and default locations from its Code.gs.
 * It replaces code only. Sheets, settings, photos and web app addresses stay as they are.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLASP = path.join(HERE, 'node_modules/@google/clasp/build/src/index.js');
const DEFAULT_SOURCE = '../../gas_project';
const MANIFEST = 'appsscript.json';
const NOT_APP_CODE = ['demo_preview']; // a design sample in sbac-task, not part of the app
const ORG_VALUES = ['ROOT_FOLDER_NAME', 'PRESET_LOCATIONS']; // values in Code.gs that belong to one organization
const WEB_APP = { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' };

const { values: opts } = parseArgs({
  options: {
    apply: { type: 'boolean', default: false },
    only: { type: 'string' },
    from: { type: 'string' },
    config: { type: 'string', default: path.join(HERE, 'orgs.json') }
  }
});

function clasp(org, dir, ...args) {
  const run = spawnSync(process.execPath, [CLASP, '--json', '--user', org.key, ...args], { cwd: dir, encoding: 'utf8' });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(`clasp ${args[0]}: ${(run.stderr || run.stdout).trim()}`);
  return JSON.parse(run.stdout);
}

function loadOrgs() {
  if (!fs.existsSync(CLASP)) throw new Error('Run "npm install" in this folder first.');
  if (!fs.existsSync(opts.config)) throw new Error('orgs.json not found. Copy orgs.example.json to orgs.json and fill it in.');
  const all = Object.entries(JSON.parse(fs.readFileSync(opts.config, 'utf8'))).map(([key, org]) => ({ key, ...org }));
  for (const field of ['scriptId', 'deploymentId']) {
    const seen = new Map();
    for (const org of all) {
      const id = org[field];
      if (field === 'scriptId' && !id) throw new Error(`${org.key}: scriptId is missing in orgs.json.`);
      if (!id) continue;
      if (id.startsWith('PASTE_')) throw new Error(`${org.key}: fill in ${field} in orgs.json, or remove this organization.`);
      if (seen.has(id)) throw new Error(`${org.key} and ${seen.get(id)} have the same ${field} in orgs.json.`);
      seen.set(id, org.key);
    }
  }
  if (!opts.only) return all;
  const keys = opts.only.split(',').map(k => k.trim());
  const unknown = keys.filter(k => !all.some(o => o.key === k));
  if (unknown.length) throw new Error(`Not in orgs.json: ${unknown.join(', ')}`);
  return all.filter(o => keys.includes(o.key));
}

/** Read a code folder as { fileName: text }. Scripts always get the .gs ending, so Code.js and Code.gs match. */
function readCode(dir) {
  const files = {};
  for (const entry of fs.readdirSync(dir, { recursive: true })) {
    const name = entry.split(path.sep).join('/');
    const { dir: folder, name: base, ext } = path.posix.parse(name);
    if (!['.gs', '.js', '.html'].includes(ext) && name !== MANIFEST) continue;
    if (NOT_APP_CODE.includes(base)) continue;
    const text = fs.readFileSync(path.join(dir, entry), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    files[path.posix.join(folder, base + (ext === '.js' ? '.gs' : ext))] = text;
  }
  return files;
}

function writeCode(dir, files) {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
}

const same = (a, b) => (a ?? '').trimEnd() === (b ?? '').trimEnd();
const changedFiles = (before, after) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(n => !same(before[n], after[n])).sort();

/** Without the right web app block, a new version would break the organization's web address. */
function withWebApp(manifestText) {
  const manifest = JSON.parse(manifestText);
  if (!manifest.webapp) return JSON.stringify({ ...manifest, webapp: WEB_APP }, null, 2);
  const { executeAs, access } = manifest.webapp;
  if (executeAs !== WEB_APP.executeAs || access !== WEB_APP.access) {
    throw new Error(`Web app is set to run as ${executeAs} for ${access}. It must be "Execute as: Me" and "Who has access: Anyone". Nothing was changed.`);
  }
  return manifestText;
}

/** Put the organization's own folder name and locations into the new Code.gs. */
function keepOrgValues(newCode, currentCode) {
  for (const name of ORG_VALUES) {
    const pattern = new RegExp(`^const ${name}\\s*=\\s*(?:'[^'\\n]*'|"[^"\\n]*"|\\[[^\\]]*\\])`, 'm');
    const own = currentCode.match(pattern)?.[0];
    if (!own || !pattern.test(newCode)) throw new Error(`Could not find ${name} in both the current and the new Code.gs. Nothing was changed.`);
    console.log(`  Keeps its own ${own.replace(/^const /, '').replace(/\s+/g, ' ')}`);
    newCode = newCode.replace(pattern, () => own);
  }
  return newCode;
}

/** Google can serve the old version for a few seconds after a deploy, so try a few times. */
async function checkLive(org, wantedVersion) {
  const url = `https://script.google.com/macros/s/${org.deploymentId}/exec?health=1`;
  let last = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await new Promise(done => setTimeout(done, 3000));
    try {
      const health = JSON.parse(await (await fetch(url)).text());
      if (health.ok && (!wantedVersion || health.version === wantedVersion)) return health.version;
      last = `it answered with version ${health.version}, expected ${wantedVersion}`;
    } catch {
      last = 'it did not answer correctly';
    }
  }
  throw new Error(`The new version was deployed, but the app check failed: ${last}. Open ${url} to look. To go back, use the --from line above.`);
}

async function updateOrg(org, work) {
  const code = path.join(work, 'code');
  fs.mkdirSync(code);
  fs.writeFileSync(path.join(work, '.clasp.json'), JSON.stringify({ scriptId: org.scriptId, rootDir: 'code' }));

  // 1. The right Google account. Deploying from another account would make the app run as that account.
  const login = clasp(org, work, 'show-authorized-user');
  if (!login.loggedIn) throw new Error(`Not signed in. Run: npx clasp login --user ${org.key}`);
  if (!org.googleAccount) throw new Error('googleAccount is missing in orgs.json.');
  if (String(login.email).toLowerCase() !== org.googleAccount.toLowerCase()) {
    throw new Error(`Signed in as ${login.email}, but orgs.json says ${org.googleAccount}. Run: npx clasp login --user ${org.key}`);
  }

  // 2. What is there now: the saved code (head) and the version people are using (live).
  const pull = (...args) => {
    fs.rmSync(code, { recursive: true, force: true });
    fs.mkdirSync(code);
    clasp(org, work, 'pull', ...args);
    return readCode(code);
  };
  const head = pull();
  let live = head;
  if (org.deploymentId) {
    const deployment = clasp(org, work, 'list-deployments').find(d => d.deploymentId === org.deploymentId);
    if (!deployment) throw new Error('This deploymentId does not belong to this scriptId. Check orgs.json.');
    if (!deployment.versionNumber) throw new Error('This deploymentId is the test (/dev) one. Use the one from the /exec address.');
    live = pull('--versionNumber', String(deployment.versionNumber));
  }

  // 3. The new code. The organization's own manifest and any extra files it has are kept.
  const source = opts.from ? path.resolve(opts.from) : path.resolve(HERE, org.source || DEFAULT_SOURCE);
  const wanted = readCode(source);
  if (!wanted['Code.gs']) throw new Error(`No Code.gs in ${source}`);
  const next = opts.from ? { ...wanted } : { ...head, ...wanted };
  next[MANIFEST] = withWebApp(opts.from ? wanted[MANIFEST] : head[MANIFEST]);
  // A new project has no values of its own yet, and a backup must go back exactly as it was.
  if (!opts.from && (org.deploymentId || live['Code.gs']?.includes('ROOT_FOLDER_NAME'))) {
    next['Code.gs'] = keepOrgValues(next['Code.gs'], live['Code.gs'] ?? '');
  }
  const extra = Object.keys(next).filter(n => !wanted[n] && n !== MANIFEST);

  const changes = changedFiles(live, next);
  console.log(`  Code from: ${source}`);
  if (extra.length) console.log(`  Kept, only in this organization: ${extra.join(', ')}`);
  const unpublished = changedFiles(live, head);
  if (unpublished.length) console.log(`  Saved in Apps Script but not live yet: ${unpublished.join(', ')}`);
  if (!changes.length && !unpublished.length) return 'already up to date';
  console.log(`  Files that change: ${changes.join(', ') || 'none'}`);
  if (!opts.apply) return 'preview only, nothing changed';

  // 4. Back up, then save and publish.
  const backup = path.join(HERE, 'backups', org.key, new Date().toISOString().replace(/[:.]/g, '-'));
  writeCode(path.join(backup, 'live'), live);
  writeCode(path.join(backup, 'head'), head);
  const goBack = path.relative(process.cwd(), path.join(backup, 'live'));
  console.log(`  To go back: node update-orgs.mjs --only ${org.key} --from "${goBack}" --apply`);

  const version = next['Code.gs'].match(/const APP_VERSION = '([^']+)'/)?.[1];
  writeCode(code, next);
  clasp(org, work, 'push', '--force');
  if (!org.deploymentId) return 'code saved. Now deploy it once by hand, then add its deploymentId to orgs.json';
  try {
    const label = `${opts.from ? 'Back to' : 'Update to'} ${version || 'new code'}`;
    const { versionNumber } = clasp(org, work, 'create-version', label);
    clasp(org, work, 'update-deployment', org.deploymentId, '--versionNumber', String(versionNumber), '--description', label);
  } catch (err) {
    writeCode(code, head);
    try {
      clasp(org, work, 'push', '--force');
    } catch (undoErr) {
      throw new Error(`${err.message}\n  The saved code could not be put back either (${undoErr.message}). A copy is in ${backup}. People still use the old version.`);
    }
    throw new Error(`${err.message}\n  The saved code was put back. People still use the old version.`);
  }
  return `updated, live version ${await checkLive(org, version)}`;
}

async function main() {
  if (opts.from && (!opts.only || opts.only.includes(','))) throw new Error('--from needs --only with one organization.');
  const results = [];
  for (const org of loadOrgs()) {
    console.log(`\n${org.name || org.key}`);
    // clasp refuses folders reached through a link, and the temp folder is one on a Mac.
    const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'update-orgs-')));
    try {
      results.push([org, true, await updateOrg(org, work)]);
    } catch (err) {
      results.push([org, false, err.message]);
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
    console.log(`  ${results.at(-1)[2]}`);
  }
  console.log('\nSummary');
  for (const [org, ok, message] of results) console.log(`  ${ok ? 'OK    ' : 'FAILED'} ${org.key}: ${message.split('\n')[0]}`);
  if (results.some(r => !r[1])) process.exitCode = 1;
  else if (!opts.apply) console.log('\nThis was a preview. Add --apply to update.');
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});
