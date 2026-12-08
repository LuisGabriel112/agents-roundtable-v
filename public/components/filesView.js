// FilesView: interfaces, adjuntos y carpetas de la sala; cada enlace abre una vista previa aislada.
import { fileHref, interfacesOf, foldersOf } from '../core/fileTree.js';
import { createInterfaceGallery } from './interfaceGallery.js';

const link = (dom, href, label) => dom.h('li', {}, dom.h('a', { href, target: '_blank', rel: 'noopener noreferrer', title: label }, label));
const list = (dom, items) => dom.h('ul', {}, ...items);
const heading = (dom, text) => dom.h('h3', {}, text);

function pageNodes(dom, pages, gallery) {
  if (!pages.length) return [dom.h('p', { className: 'caption' }, 'Sin páginas HTML.')];
  return [dom.button('Ver galería', () => gallery.show(pages), { className: 'open-gallery' }),
    list(dom, pages.map(({ href, label }) => link(dom, href, label)))];
}

function interfaceSection({ dom, gallery }, roomId, roots) {
  const pages = interfacesOf(roots).map(({ root, path }) => ({ label: path, href: fileHref(roomId, root, path) }));
  return [heading(dom, `Interfaces (${pages.length})`), ...pageNodes(dom, pages, gallery)];
}

function uploadSection(dom, { id, uploads = [] }) {
  if (!uploads.length) return [];
  const items = uploads.map(upload => link(dom, `/api/rooms/${id}/attachments/${upload.id}`, upload.name));
  return [heading(dom, `Adjuntos (${uploads.length})`), list(dom, items)];
}

function folderNode(dom, hrefOf, [folder, names]) {
  const prefix = folder ? folder + '/' : '';
  return dom.h('details', { open: !folder },
    dom.h('summary', {}, `${folder || 'Raíz'} (${names.length})`),
    list(dom, names.map(name => link(dom, hrefOf(prefix + name), name))));
}

function rootSection(dom, roomId, { name, path, files, truncated }, index) {
  const title = dom.h('h3', { title: path }, name);
  const folders = foldersOf(files).map(entry => folderNode(dom, file => fileHref(roomId, index, file), entry));
  const notice = truncated ? dom.h('p', { className: 'caption' }, 'Lista recortada: hay más archivos en esta carpeta.') : null;
  return [title, ...folders, notice].filter(Boolean);
}

const listingNodes = (view, room, { roots }, dom = view.dom) => [
  ...interfaceSection(view, room.id, roots),
  ...uploadSection(dom, room),
  ...roots.flatMap((entry, index) => rootSection(dom, room.id, entry, index)),
];

// Cambia cuando puede haber archivos distintos: otra sala u otras carpetas, un turno o un adjunto.
const stampOf = ({ id, workspace, extraFolders, running, uploads }) => JSON.stringify([id, workspace, extraFolders, running, uploads?.length]);

const shell = (dom, body, refresh) => dom.h('div', { className: 'files' },
  dom.h('header', {}, dom.h('h2', {}, 'Archivos'), dom.button('Actualizar', refresh, { className: 'ghost' })), body);

function createRefresher(view, load, body) {
  const { dom } = view;
  let request = 0;
  return async function refresh(room) {
    if (!room) return;
    const turn = ++request;
    const nodes = await load(room.id)
      .then(listing => listingNodes(view, room, listing))
      .catch(error => [dom.h('p', { className: 'warn', role: 'alert' }, error.message)]);
    // Otra sala pudo pedirse mientras llegaba esta respuesta.
    if (turn === request) body.replaceChildren(...nodes);
  };
}

export function createFilesView(dom, { load }) {
  const body = dom.h('div', { className: 'files-body' });
  const gallery = createInterfaceGallery(dom);
  const refresh = createRefresher({ dom, gallery }, load, body);
  let room = null, stamp = '', visible = false;

  function update(next) {
    const nextStamp = stampOf(next), changed = nextStamp !== stamp;
    room = next;
    stamp = nextStamp;
    if (changed && visible) refresh(room);
  }

  function setVisible(on) {
    visible = on;
    if (on) refresh(room);
  }

  // La galería se monta fuera del panel: un modal dentro de un panel oculto dejaría la pantalla bloqueada.
  return { root: shell(dom, body, () => refresh(room)), overlay: gallery.root, update, setVisible };
}
