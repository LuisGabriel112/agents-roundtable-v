// Encabezado compacto del chat: título, estado, aviso de aprobaciones y control de paneles.
import { iconNode } from '../ui/icons.js';

const pendingText = count => (count === 1 ? '1 aprobación pendiente' : `${count} aprobaciones pendientes`);

const iconButton = (dom, icon, label, className, run) =>
  dom.button(iconNode(dom, icon), run, { className: 'ghost icon-only ' + className, title: label, 'aria-label': label });

function createButtons(dom, { layout, showApprovals }) {
  return {
    left: iconButton(dom, 'panel', 'Mostrar navegación', 'burger', () => layout.toggle('left')),
    alert: dom.button('', showApprovals, { className: 'pending-alert', hidden: true }),
    focus: iconButton(dom, 'focus', 'Modo concentración', 'focus-toggle', () => layout.focusMode()),
    right: iconButton(dom, 'users', 'Control de agentes', 'control-toggle', () => layout.toggle('right')),
  };
}

export function createChatHeader(dom, deps) {
  const { layout, rename } = deps;
  const title = dom.h('h1', { title: 'Doble clic para renombrar' });
  const status = dom.h('p', { className: 'subtitle', role: 'status' });
  const buttons = createButtons(dom, deps);
  let count = 0;

  function refresh() {
    buttons.alert.hidden = !count || layout.visible('right');
    buttons.alert.textContent = pendingText(count);
    buttons.focus.setAttribute('aria-pressed', layout.focused());
    buttons.right.setAttribute('aria-pressed', layout.visible('right'));
  }

  title.addEventListener('dblclick', () => rename());
  layout.subscribe(refresh);
  const root = dom.h('header', { className: 'chat-head' }, buttons.left, dom.h('div', { className: 'titles' }, title, status),
    buttons.alert, buttons.focus, buttons.right);
  return { root, title, status, pending(next) { count = next; refresh(); } };
}
