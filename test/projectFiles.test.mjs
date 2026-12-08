import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { isVisible, listFiles, listProject, contentType, resolveFile, sendPreview, PREVIEW_POLICY } from '../projectFiles.mjs';

const ROOT = resolve('/proj');
const at = path => join(ROOT, ...path.split('/').filter(Boolean));

function fakeDisk(paths, links = {}) {
  const files = paths.map(at);
  const dirent = (name, folder) => ({ name, isFile: () => !folder, isDirectory: () => folder });
  return {
    async readdir(folder) {
      const prefix = join(folder, '/');
      const names = files.filter(f => f.startsWith(prefix)).map(f => f.slice(prefix.length).split(/[\\/]/));
      if (!names.length) throw Error('ENOENT');
      return [...new Map(names.map(([name, ...rest]) => [name, dirent(name, rest.length > 0)])).values()];
    },
    realpath: async path => links[path] ?? path,
    readFile: async path => Buffer.from('contenido de ' + path),
  };
}

test('visibilidad: oculta puntos, dependencias, llaves y secretos', () => {
  for (const name of ['.env', '.git', 'node_modules', 'venv', 'prod.env', 'a.pem', 'b.KEY', 'id_rsa', 'client_secret_1.apps.json', 'credentials.yml', '..'])
    assert.equal(isVisible(name), false, name);
  for (const name of ['index.html', 'secretsManager.js', 'data', 'environment.ts']) assert.equal(isVisible(name), true, name);
});

test('listado: recorre por niveles, omite lo oculto y las carpetas reservadas', async () => {
  const fs = fakeDisk(['b.txt', 'web/index.html', 'web/css/a.css', '.env', 'node_modules/x.js', 'mesa/rooms.json']);
  assert.deepEqual(await listFiles(ROOT, { fs, hidden: [at('mesa')] }), { files: ['b.txt', 'web/index.html', 'web/css/a.css'], truncated: false });
});

test('listado: avisa cuando recorta por cantidad o por profundidad', async () => {
  const fs = fakeDisk(['a', 'b', 'c', 'x/y/z']);
  assert.deepEqual(await listFiles(ROOT, { fs, limit: 2 }), { files: ['a', 'b'], truncated: true });
  assert.deepEqual(await listFiles(ROOT, { fs, depth: 2 }), { files: ['a', 'b', 'c'], truncated: true });
  assert.deepEqual(await listFiles(ROOT, { fs, limit: 4 }), { files: ['a', 'b', 'c', 'x/y/z'], truncated: false });
});

test('listado: una carpeta por raíz con su nombre', async () => {
  const listing = await listProject([ROOT], { fs: fakeDisk(['a.md']) });
  assert.deepEqual(listing, { roots: [{ name: 'proj', path: ROOT, files: ['a.md'], truncated: false }] });
});

test('tipos: páginas y recursos con su tipo, código como texto, lo demás descarga', () => {
  assert.match(contentType('a/INDEX.HTML'), /^text\/html/);
  assert.match(contentType('a.mjs'), /^text\/javascript/);
  assert.match(contentType('a.svg'), /^image\/svg\+xml/);
  for (const name of ['a.py', 'README.md', 'LICENSE', 'a.ts']) assert.match(contentType(name), /^text\/plain/, name);
  assert.equal(contentType('a.exe'), 'application/octet-stream');
});

test('resolver: entrega la ruta real de un archivo permitido', async () => {
  assert.equal(await resolveFile(ROOT, 'web/mi%20pagina.html', { fs: fakeDisk([]) }), at('web/mi pagina.html'));
});

test('resolver: rechaza salidas, ocultos, enlaces hacia fuera y nombres disfrazados', async () => {
  const links = { [at('fuera.txt')]: resolve('/otro/x.txt'), [at('ENV~1')]: at('.env'), [at('atajo.json')]: at('mesa/rooms.json') };
  const options = { fs: fakeDisk([], links), hidden: [at('mesa')] };
  for (const path of ['..%2Fx', '%2e%2e/x', '.env', 'a%5Cb', 'a.txt:stream', 'web//a', '%ZZ', 'fuera.txt', 'ENV~1', 'atajo.json', 'mesa/rooms.json'])
    await assert.rejects(resolveFile(ROOT, path, options), { status: 404 }, path);
  // Una carpeta inexistente falla antes de abrir promesas que quedarían sin atender.
  const touched = [];
  await assert.rejects(resolveFile(undefined, 'a', { fs: { realpath: async path => touched.push(path) } }), TypeError);
  assert.deepEqual(touched, []);
});

test('vista previa: aislada, con tipo y sin permiso de conectarse', async () => {
  const sent = { headers: {} };
  const res = {
    setHeader: (name, value) => { sent.headers[name] = value; },
    writeHead(status, headers) { Object.assign(sent.headers, headers); sent.status = status; return this; },
    end: body => { sent.body = String(body); },
  };
  await sendPreview(res, { root: ROOT, path: 'a.html', fs: fakeDisk([]) });
  assert.equal(sent.status, 200);
  assert.equal(sent.headers['Content-Security-Policy'], PREVIEW_POLICY);
  assert.match(PREVIEW_POLICY, /^sandbox allow-scripts;/);
  assert.match(PREVIEW_POLICY, /connect-src 'none'/);
  assert.doesNotMatch(PREVIEW_POLICY, /allow-same-origin/);
  // Solo la propia Mesa puede enmarcar la vista previa.
  assert.match(PREVIEW_POLICY, /frame-ancestors 'self'$/);
  assert.equal(sent.headers['Content-Disposition'], undefined);
  assert.equal(sent.body, 'contenido de ' + at('a.html'));
  await sendPreview(res, { root: ROOT, path: 'x.exe', fs: fakeDisk([]) });
  assert.equal(sent.headers['Content-Disposition'], "attachment; filename*=UTF-8''x.exe");
});
