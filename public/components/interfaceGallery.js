// Galería de interfaces: miniaturas reales para escoger y una vista grande que sí se puede usar.
import { createDialog } from '../ui/dialog.js';

// «sandbox» va antes que «src»: el aislamiento debe existir cuando la página empiece a cargar.
const frame = (dom, { href, label }, extra) => dom.h('iframe', { sandbox: 'allow-scripts', src: href, title: 'Vista previa de ' + label, ...extra });

const card = (dom, page, pick) => dom.h('article', { className: 'card' },
  dom.h('div', { className: 'thumb' }, frame(dom, page, { loading: 'lazy', tabIndex: -1 })),
  dom.button(page.label, () => pick(page), { className: 'card-pick', title: page.label }));

const viewerBar = (dom, { href, label }, back) => dom.h('div', { className: 'viewer-bar' },
  dom.button('← Volver', back, { className: 'ghost' }),
  dom.h('code', {}, label),
  dom.h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir en pestaña'));

export function createInterfaceGallery(dom) {
  const dialog = createDialog(dom, 'Interfaces');
  dialog.root.classList.add('gallery');
  // Sin marcos montados las páginas dejan de ejecutarse al cerrar.
  dialog.root.addEventListener('close', () => dialog.body.replaceChildren());

  function showGrid(pages) {
    const pick = page => dialog.body.replaceChildren(
      viewerBar(dom, page, () => showGrid(pages)), frame(dom, page, { className: 'viewer' }));
    dialog.body.replaceChildren(dom.h('div', { className: 'gallery-grid' }, ...pages.map(page => card(dom, page, pick))));
  }

  return { root: dialog.root, show: pages => { showGrid(pages); dialog.show(); } };
}
