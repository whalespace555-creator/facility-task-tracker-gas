/** Test stand-in for Google: answers the calls clasp and update-orgs.mjs make, from the JSON file in FAKE_GOOGLE. */
import fs from 'node:fs';
import https from 'node:https';
import { PassThrough } from 'node:stream';

const file = process.env.FAKE_GOOGLE;

function answer(method, url, token, body) {
  const google = JSON.parse(fs.readFileSync(file, 'utf8'));
  const save = () => fs.writeFileSync(file, JSON.stringify(google));
  const email = String(token || '').replace('Bearer ', '');
  if (url.pathname.endsWith('/userinfo')) return [200, { email }];

  const liveId = url.pathname.match(/^\/macros\/s\/([^/]+)\/exec$/)?.[1];
  if (liveId) {
    const script = Object.values(google).find(s => s.deployments[liveId]);
    const code = script.versions[script.deployments[liveId] - 1].find(f => f.name === 'Code').source;
    return [200, { ok: !script.brokenApp, version: code.match(/APP_VERSION = '([^']+)'/)[1] }];
  }

  const [, scriptId, rest] = url.pathname.match(/^\/v1\/projects\/([^/]+)\/(.+)$/);
  const script = google[scriptId];
  if (!script || script.owner !== email) return [403, { error: { code: 403, message: 'The caller does not have permission' } }];
  if (rest === 'content' && method === 'GET') {
    const version = url.searchParams.get('versionNumber');
    return [200, { files: version ? script.versions[version - 1] : script.head }];
  }
  if (rest === 'content') { script.head = body.files; save(); return [200, body]; }
  if (rest === 'versions') {
    if (script.versionsFull) return [400, { error: { code: 400, message: 'Too many versions' } }];
    script.versions.push(script.head); save();
    return [200, { versionNumber: script.versions.length }];
  }
  if (rest === 'deployments') {
    return [200, { deployments: Object.entries(script.deployments).map(([deploymentId, versionNumber]) => ({ deploymentId, deploymentConfig: versionNumber ? { versionNumber } : {} })) }];
  }
  const deploymentId = rest.split('/')[1];
  script.deployments[deploymentId] = body.deploymentConfig.versionNumber; save();
  return [200, { deploymentId, deploymentConfig: body.deploymentConfig }];
}

https.request = (url, options, callback) => {
  if (!(url instanceof URL)) url = typeof url === 'string' ? new URL(url) : new URL(`https://${url.hostname || url.host}${url.path}`);
  const headers = Object.fromEntries(Object.entries(options.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
  const req = Object.assign(new PassThrough(), { setTimeout() {}, setNoDelay() {}, setSocketKeepAlive() {} });
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    const text = Buffer.concat(chunks).toString();
    const [status, json] = answer(options.method || 'GET', url, headers.authorization, text ? JSON.parse(text) : null);
    const res = new PassThrough();
    Object.assign(res, { statusCode: status, statusMessage: '', headers: { 'content-type': 'application/json' }, rawHeaders: ['content-type', 'application/json'] });
    if (callback) callback(res);
    req.emit('response', res);
    res.end(JSON.stringify(json));
  });
  return req;
};

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input.url || input);
  const headers = new Headers(init.headers || input.headers);
  const [status, json] = answer(init.method || 'GET', url, headers.get('authorization'), init.body ? JSON.parse(init.body) : null);
  return new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } });
};
