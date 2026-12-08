import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from '../../public/ui/dom.js';
import { fileHref, interfacesOf, foldersOf } from '../../public/core/fileTree.js';
import { createFilesView } from '../../public/components/filesView.js';
import { createInterfaceGallery } from '../../public/components/interfaceGallery.js';
import { createRoomApi } from '../../public/api.js';
import { fakeDocument, byText, settle } from './fake-dom.mjs';

const LISTING = { roots: [
  { name: 'proj', path: 'C:/proj', files: ['z.js', 'web/index.html', 'a.md', 'web/b.css'], truncated: false },
  { name: 'otra', path: 'C:/otra', files: ['About.htm'], truncated: true },
] };
const ROOM = { id: 'r1', workspace: '', extraFolders: [], running: false, uploads: [{ id: 'u1', name: 'foto.png' }] };

function setup(load = async () => LISTING) {
  const calls = [];
  const view = createFilesView(createDom(fakeDocument()), { load: id => { calls.push(id); return load(id); } });
  return { view, calls };
}
const hrefs = root => root.querySelectorAll('a').map(a => a.href);

test('rutas: codifica cada segmento', () => {
  assert.equal(fileHref('r1', 1, 'a b/ñ#.html'), '/api/rooms/r1/files/1/a%20b/%C3%B1%23.html');
});

test('orden: interfaces de todas las carpetas por ruta', () => {
  assert.deepEqual(interfacesOf(LISTING.roots), [{ root: 1, path: 'About.htm' }, { root: 0, path: 'web/index.html' }]);
});

test('orden: raíz primero, carpetas y nombres alfabéticos', () => {
  assert.deepEqual(foldersOf(['web/b.css', 'z.js', 'lib/x/y.js', 'a10.md', 'a2.md']),
    [['', ['a2.md', 'a10.md', 'z.js']], ['lib/x', ['y.js']], ['web', ['b.css']]]);
});

test('api: pide el listado de la sala', () => {
  const asked = [];
  createRoomApi((...args) => asked.push(args)).files('r1');
  assert.deepEqual(asked, [['GET', '/api/rooms/r1/files']]);
});

test('vista: solo lee cuando está visible', async () => {
  const { view, calls } = setup();
  view.update(ROOM);
  view.setVisible(false);
  assert.deepEqual(calls, []);
  view.setVisible(true);
  await settle();
  assert.deepEqual(calls, ['r1']);
});

test('vista: interfaces, adjuntos y carpetas, en ese orden y en otra pestaña', async () => {
  const { view } = setup();
  view.update(ROOM);
  view.setVisible(true);
  await settle();
  assert.deepEqual(view.root.querySelectorAll('h3').map(h => h.textContent), ['Interfaces (2)', 'Adjuntos (1)', 'proj', 'otra']);
  assert.deepEqual(hrefs(view.root).slice(0, 4), [
    '/api/rooms/r1/files/1/About.htm', '/api/rooms/r1/files/0/web/index.html',
    '/api/rooms/r1/attachments/u1', '/api/rooms/r1/files/0/a.md']);
  const link = view.root.querySelector('a');
  assert.deepEqual([link.target, link.rel], ['_blank', 'noopener noreferrer']);
  assert.deepEqual(view.root.querySelectorAll('details').map(d => d.open), [true, false, true]);
  assert.match(view.root.textContent, /Lista recortada/);
});

test('vista: vuelve a leer al terminar un turno, al cambiar de sala y al actualizar', async () => {
  const { view, calls } = setup();
  view.update(ROOM);
  view.setVisible(true);
  view.update({ ...ROOM });
  assert.equal(calls.length, 1);
  view.update({ ...ROOM, running: true });
  view.update({ ...ROOM, id: 'r2' });
  assert.deepEqual(calls, ['r1', 'r1', 'r2']);
  await settle();
  byText(view.root, 'button', 'Actualizar').click();
  assert.equal(calls.length, 4);
});

test('vista: descarta respuestas atrasadas y muestra los errores', async () => {
  const waiting = [];
  const { view } = setup(() => new Promise((done, failed) => waiting.push({ done, failed })));
  view.setVisible(true);
  view.update(ROOM);
  view.update({ ...ROOM, id: 'r2' });
  waiting[1].done({ roots: [] });
  waiting[0].done(LISTING);
  await settle();
  assert.equal(view.root.querySelector('h3').textContent, 'Interfaces (0)');
  assert.match(view.root.textContent, /Sin páginas HTML/);
  view.setVisible(true);
  waiting[2].failed(Error('Sin conexión'));
  await settle();
  assert.match(view.root.textContent, /Sin conexión/);
});

const PAGES = [{ label: 'a/index.html', href: '/api/rooms/r1/files/0/a/index.html' }, { label: 'b.html', href: '/api/rooms/r1/files/0/b.html' }];
const frames = root => root.querySelectorAll('iframe');
const openGallery = () => {
  const gallery = createInterfaceGallery(createDom(fakeDocument()));
  gallery.show(PAGES);
  return gallery;
};

test('galería: una tarjeta por interfaz con miniatura real, aislada e inerte', () => {
  const { root } = openGallery();
  assert.equal(root.open, true);
  assert.deepEqual(frames(root).map(f => [f.src, f.sandbox, f.loading, f.tabIndex]), PAGES.map(p => [p.href, 'allow-scripts', 'lazy', -1]));
  assert.deepEqual(root.querySelectorAll('button').map(b => b.textContent), ['Cerrar', 'a/index.html', 'b.html']);
});

test('galería: al escoger muestra una sola página grande y permite volver', () => {
  const { root } = openGallery();
  byText(root, 'button', 'b.html').click();
  assert.deepEqual(frames(root).map(f => [f.src, f.sandbox, f.className]), [[PAGES[1].href, 'allow-scripts', 'viewer']]);
  const outside = root.querySelector('a');
  assert.deepEqual([outside.href, outside.target, outside.rel], [PAGES[1].href, '_blank', 'noopener noreferrer']);
  byText(root, 'button', 'Volver').click();
  assert.equal(frames(root).length, 2);
});

test('galería: al cerrar se desmontan las páginas', () => {
  const { root } = openGallery();
  byText(root, 'button', 'Cerrar').click();
  root.dispatch('close');
  assert.deepEqual([root.open, frames(root).length], [false, 0]);
});

test('vista: el botón de galería abre las mismas interfaces ordenadas', async () => {
  const { view } = setup();
  view.update(ROOM);
  view.setVisible(true);
  await settle();
  byText(view.root, 'button', 'Ver galería').click();
  assert.equal(view.overlay.open, true);
  assert.deepEqual(frames(view.overlay).map(f => f.src), ['/api/rooms/r1/files/1/About.htm', '/api/rooms/r1/files/0/web/index.html']);
});

test('vista: sin interfaces no ofrece galería', async () => {
  const { view } = setup(async () => ({ roots: [] }));
  view.update(ROOM);
  view.setVisible(true);
  await settle();
  assert.equal(byText(view.root, 'button', 'Ver galería'), undefined);
});
