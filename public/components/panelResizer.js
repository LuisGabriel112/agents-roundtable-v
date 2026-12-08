// Borde arrastrable de un panel, con alternativa por teclado.
import { PANELS } from '../core/layout.js';

const STEP = 16;

function bindKeys(node, side, layout, direction) {
  const targets = {
    ArrowRight: () => layout.width(side) + STEP * direction,
    ArrowLeft: () => layout.width(side) - STEP * direction,
    Home: () => PANELS[side].min,
    End: () => PANELS[side].max,
  };
  node.addEventListener('keydown', event => {
    if (!targets[event.key]) return;
    event.preventDefault();
    layout.resize(side, targets[event.key](), true);
  });
}

function bindPointer(node, side, layout, direction) {
  let start = null;
  const move = (event, commit) => layout.resize(side, start.width + (event.clientX - start.x) * direction, commit);
  node.addEventListener('pointerdown', event => {
    event.preventDefault();
    node.setPointerCapture?.(event.pointerId);
    start = { x: event.clientX, width: layout.width(side) };
  });
  node.addEventListener('pointermove', event => { if (start) move(event, false); });
  node.addEventListener('pointerup', event => {
    if (!start) return;
    move(event, true);
    start = null;
  });
}

export function createResizer(dom, side, layout) {
  const label = 'Ancho del panel de ' + PANELS[side].label;
  const node = dom.h('div', { className: 'resizer ' + side, tabIndex: 0, title: label, role: 'separator',
    'aria-orientation': 'vertical', 'aria-label': label, 'aria-valuemin': PANELS[side].min, 'aria-valuemax': PANELS[side].max });
  // El panel derecho crece hacia la izquierda.
  const direction = side === 'left' ? 1 : -1;
  bindKeys(node, side, layout, direction);
  bindPointer(node, side, layout, direction);
  return node;
}
