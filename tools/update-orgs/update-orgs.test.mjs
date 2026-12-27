/** Runs the real script and the real clasp against a stand-in for Google. Run with: npm test */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB_APP = { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' };
const manifest = (webapp = WEB_APP) => JSON.stringify({ timeZone: 'Asia/Bangkok', webapp });
const code = (version, folder, places) => `const APP_VERSION = '${version}';\nconst ROOT_FOLDER_NAME = '${folder}';\nconst PRESET_LOCATIONS = [\n  '${places}'\n];\n`;
const project = (version, webapp) => [
  { name: 'appsscript', type: 'JSON', source: manifest(webapp) },
  { name: 'Code', type: 'SERVER_JS', source: code(version, 'Own $& folder', 'Own building') },
  { name: 'Index', type: 'HTML', source: `<p>${version}</p>\n` }
];

function setup(t, change = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'update-orgs-test-'));
  const id = path.basename(dir).toLowerCase();
  const [a, b] = [`${id}-a`, `${id}-b`];
  t.after(() => {
    for (const p of [dir, path.join(HERE, 'backups', a), path.join(HERE, 'backups', b)]) fs.rmSync(p, { recursive: true, force: true });
  });
  const source = path.join(dir, 'source');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source, 'Code.gs'), code('v2', 'Shared folder', 'Shared building').replaceAll('\n', '\r\n'));
  fs.writeFileSync(path.join(source, 'Index.html'), '<p>v2</p>\n');
  fs.writeFileSync(path.join(source, 'New.gs'), 'function added() {}\n');
  fs.writeFileSync(path.join(source, 'demo_preview.html'), 'sample');
  const google = {
    scriptA: { owner: 'a@example.com', head: project('v1'), versions: [project('v1')], deployments: { liveA: 1, testA: 0 } },
    scriptB: { owner: 'b@example.com', head: project('v1'), versions: [project('v1')], deployments: { liveB: 1 } }
  };
  const orgs = {
    [a]: { googleAccount: 'a@example.com', scriptId: 'scriptA', deploymentId: 'liveA', source },
    [b]: { googleAccount: 'b@example.com', scriptId: 'scriptB', deploymentId: 'liveB', source }
  };
  change({ google, orgs, a, b });
  const at = name => path.join(dir, name);
  const login = email => ({ type: 'authorized_user', client_id: 'x', client_secret: 'x', refresh_token: 'x', access_token: email, expiry_date: Date.now() + 3600e3 });
  fs.writeFileSync(at('google.json'), JSON.stringify(google));
  fs.writeFileSync(at('orgs.json'), JSON.stringify(orgs));
  fs.writeFileSync(at('login.json'), JSON.stringify({ tokens: { [a]: login('a@example.com'), [b]: login('b@example.com') } }));
  return {
    a, b,
    google: () => JSON.parse(fs.readFileSync(at('google.json'), 'utf8')),
    run: (...args) => {
      const run = spawnSync(process.execPath, [path.join(HERE, 'update-orgs.mjs'), '--config', at('orgs.json'), ...args], {
        cwd: HERE, encoding: 'utf8',
        env: { ...process.env, FAKE_GOOGLE: at('google.json'), clasp_config_auth: at('login.json'), NODE_OPTIONS: `--import ${pathToFileURL(path.join(HERE, 'fake-google.mjs'))}` }
      });
      return { ok: run.status === 0, out: run.stdout + run.stderr };
    }
  };
}
const file = (files, name) => files.find(f => f.name === name)?.source;

test('preview changes nothing', t => {
  const s = setup(t);
  const before = s.google();
  const { ok, out } = s.run();
  assert.ok(ok, out);
  assert.match(out, /Files that change: Code\.gs, Index\.html, New\.gs/);
  assert.deepEqual(s.google(), before);
});

test('updates every organization, each with its own account, and a second run has nothing to do', t => {
  const s = setup(t, ({ google }) => google.scriptA.head.push({ name: 'OnlyHere', type: 'SERVER_JS', source: 'function own() {}' }));
  const { ok, out } = s.run('--apply');
  assert.ok(ok, out);
  const { scriptA, scriptB } = s.google();
  assert.equal(scriptA.deployments.liveA, 2);
  assert.equal(scriptB.deployments.liveB, 2);
  assert.match(file(scriptA.versions[1], 'Code'), /v2/);
  assert.equal(file(scriptA.versions[1], 'Code'), code('v2', 'Own $& folder', 'Own building'));
  assert.equal(file(scriptA.versions[1], 'OnlyHere'), 'function own() {}');
  assert.equal(file(scriptB.versions[1], 'demo_preview'), undefined);
  assert.deepEqual(JSON.parse(file(scriptB.versions[1], 'appsscript')), JSON.parse(manifest()));
  const again = s.run('--apply');
  assert.equal(again.out.match(/already up to date/g).length, 4, again.out);
  assert.equal(s.google().scriptA.versions.length, 2);
});

test('one failure puts that code back and does not stop the others', t => {
  const s = setup(t, ({ google }) => { google.scriptA.versionsFull = true; });
  const { ok, out } = s.run('--apply');
  assert.equal(ok, false);
  assert.match(out, /Too many versions[\s\S]*put back/);
  const { scriptA, scriptB } = s.google();
  assert.match(file(scriptA.head, 'Code'), /v1/);
  assert.equal(file(scriptA.head, 'New'), undefined);
  assert.equal(scriptA.deployments.liveA, 1);
  assert.equal(scriptB.deployments.liveB, 2);
});

test('goes back to a backup exactly', t => {
  const s = setup(t);
  const { out } = s.run('--only', s.a, '--apply');
  const backup = out.match(/--from "([^"]+)"/)[1];
  assert.equal(s.google().scriptB.versions.length, 1);
  const back = s.run('--only', s.a, '--from', backup, '--apply');
  assert.ok(back.ok, back.out);
  const { scriptA } = s.google();
  assert.equal(scriptA.deployments.liveA, 3);
  assert.match(file(scriptA.versions[2], 'Code'), /v1/);
  assert.equal(file(scriptA.versions[2], 'New'), undefined);
});

test('a new organization gets the code and the web app setting, with nothing deployed', t => {
  const s = setup(t, ({ google, orgs, a }) => {
    orgs[a].deploymentId = '';
    google.scriptA = { owner: 'a@example.com', head: [{ name: 'appsscript', type: 'JSON', source: '{"timeZone":"Asia/Bangkok"}' }, { name: 'Code', type: 'SERVER_JS', source: 'function myFunction() {}' }], versions: [], deployments: {} };
  });
  const { ok, out } = s.run('--only', s.a, '--apply');
  assert.ok(ok, out);
  assert.match(out, /deploy it once by hand/);
  const { scriptA } = s.google();
  assert.equal(file(scriptA.head, 'Code'), code('v2', 'Shared folder', 'Shared building'));
  assert.deepEqual(JSON.parse(file(scriptA.head, 'appsscript')), { timeZone: 'Asia/Bangkok', webapp: WEB_APP });
  assert.equal(scriptA.versions.length, 0);
});

for (const [name, change, message] of [
  ['the wrong Google account', ({ orgs, a }) => { orgs[a].googleAccount = 'other@example.com'; }, /Signed in as a@example\.com/],
  ['the test deployment', ({ orgs, a }) => { orgs[a].deploymentId = 'testA'; }, /\/dev/],
  ['a deployment of another script', ({ orgs, a, b }) => { orgs[a].deploymentId = 'other'; }, /does not belong/],
  ['a web app that runs as the visitor', ({ google }) => { google.scriptA.head = project('v1', { executeAs: 'USER_ACCESSING', access: 'ANYONE' }); }, /Execute as: Me/],
  ['code with no folder name of its own', ({ google }) => { google.scriptA.versions[0][1].source = "const APP_VERSION = 'v1';"; }, /Could not find ROOT_FOLDER_NAME/],
  ['two organizations sharing one script', ({ orgs, a, b }) => { orgs[b].scriptId = 'scriptA'; }, /same scriptId/]
]) {
  test(`stops before changing anything: ${name}`, t => {
    const s = setup(t, change);
    const before = s.google().scriptA;
    const { ok, out } = s.run('--only', s.a, '--apply');
    assert.equal(ok, false, out);
    assert.match(out, message);
    assert.deepEqual(s.google().scriptA, before);
  });
}

test('says so when the app does not answer after a deploy', t => {
  const s = setup(t, ({ google }) => { google.scriptA.brokenApp = true; });
  const { ok, out } = s.run('--only', s.a, '--apply');
  assert.equal(ok, false);
  assert.match(out, /was deployed, but the app check failed/);
});
