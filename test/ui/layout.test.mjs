import test from 'node:test';
import assert from 'node:assert/strict';
import { PANELS, resolveLayout, roomFor, clampWidth } from '../../public/core/layout.js';
import { createPanelLayout } from '../../public/components/panelLayout.js';
import { createResizer } from '../../public/components/panelResizer.js';
import { createChatHeader } from '../../public/components/chatHeader.js';
import { createChatHistory } from '../../public/components/chatHistory.js';
import { createTypewriter } from '../../public/ui/typewriter.js';
import { createDom } from '../../public/ui/dom.js';
import { fakeDocument } from './fake-dom.mjs';
import { roomFixture } from './fixtures.mjs';

const setup = () => { const document = fakeDocument(); return { document, dom: createDom(document) }; };
const wanted = (extra = {}) => ({ collapsed: false, rightHidden: false, leftWidth: 260, rightWidth: 340, ...extra });

test('distribución: anchos iniciales y encogimiento para no ahogar el chat', () => {
  assert.deepEqual(resolveLayout(wanted(), 1920), { left: 260, right: 340, leftOverlay: false, rightOverlay: false });
  assert.deepEqual(resolveLayout(wanted({ leftWidth: 380, rightWidth: 480 }), 1366), { left: 326, right: 480, leftOverlay: false, rightOverlay: false });
  assert.deepEqual(resolveLayout(wanted({ rightWidth: 480 }), 1100), { left: 200, right: 340, leftOverlay: false, rightOverlay: false });
});

test('distribución: ocultos, medianas y pequeñas', () => {
  assert.deepEqual(resolveLayout(wanted({ collapsed: true, rightHidden: true }), 1440), { left: 0, right: 0, leftOverlay: false, rightOverlay: false });
  assert.deepEqual(resolveLayout(wanted(), 1024), { left: 260, right: 0, leftOverlay: false, rightOverlay: true });
  assert.deepEqual(resolveLayout(wanted({ collapsed: true }), 1024), { left: 0, right: 340, leftOverlay: false, rightOverlay: false });
  assert.deepEqual(resolveLayout(wanted(), 390), { left: 0, right: 0, leftOverlay: true, rightOverlay: true });
  assert.equal(resolveLayout(wanted(), 821).left, 260);
  assert.equal(resolveLayout(wanted(), 820).leftOverlay, true);
});

test('distribución: límites de ancho y espacio disponible', () => {
  assert.equal(clampWidth('left', 20), PANELS.left.min);
  assert.equal(clampWidth('right', 9000), PANELS.right.max);
  assert.equal(clampWidth('right', 400, 300.4), 300);
  assert.equal(roomFor(1366, 260), 546);
});

function layoutHarness({ width = 1440, preferences = wanted() } = {}) {
  const s = setup();
  const root = s.dom.h('div');
  const screen = { width };
  const applied = [], saved = [];
  const change = patch => { Object.assign(preferences, patch); saved.push(patch); layout.apply(); };
  const layout = createPanelLayout(root, { preferences, change, viewport: () => screen.width });
  layout.subscribe(() => applied.push(1));
  layout.apply();
  const has = name => root.classList.contains(name);
  return { ...s, root, layout, preferences, screen, applied, saved, has };
}

test('paneles: publica anchos y alterna los cuatro estados', () => {
  const h = layoutHarness();
  assert.deepEqual([h.root.style.props['--left'], h.root.style.props['--right']], ['260px', '340px']);
  h.layout.toggle('right');
  assert.ok(h.has('right-hidden') && !h.has('left-hidden'));
  assert.equal(h.layout.visible('right'), false);
  h.layout.toggle('right');
  h.layout.toggle('left');
  assert.ok(h.has('left-hidden') && !h.has('right-hidden'));
  h.layout.focusMode();
  assert.ok(h.has('left-hidden') && h.has('right-hidden'));
  assert.equal(h.layout.focused(), true);
  h.layout.focusMode();
  assert.ok(!h.has('left-hidden') && !h.has('right-hidden'));
  assert.ok(h.applied.length >= 6);
});

test('paneles: en pantallas pequeñas son cajones y no tocan la preferencia', () => {
  const h = layoutHarness({ width: 390 });
  h.layout.toggle('right');
  assert.ok(h.has('drawer-right'));
  assert.equal(h.layout.visible('right'), true);
  h.layout.toggle('left');
  assert.ok(h.has('drawer-left') && !h.has('drawer-right'));
  h.root.dispatch('keydown', { key: 'a' });
  assert.ok(h.has('drawer-left'));
  h.root.dispatch('keydown', { key: 'Escape' });
  assert.ok(!h.has('drawer-left'));
  h.layout.open('right');
  h.layout.open('right');
  assert.ok(h.has('drawer-right'));
  h.layout.closeDrawers();
  assert.deepEqual(h.saved, []);
});

test('paneles: al agrandar la ventana los cajones se cierran solos', () => {
  const h = layoutHarness({ width: 390 });
  h.layout.toggle('right');
  h.screen.width = 1440;
  h.layout.apply();
  assert.ok(!h.has('drawer-right'));
  assert.equal(h.layout.visible('right'), true);
});

test('paneles: redimensionar respeta límites y solo guarda al soltar', () => {
  const h = layoutHarness({ width: 1366 });
  h.layout.resize('right', 900);
  assert.equal(h.preferences.rightWidth, 480);
  assert.deepEqual(h.saved, []);
  h.layout.resize('left', 900, true);
  assert.equal(h.preferences.leftWidth, 326);
  assert.equal(h.saved.length, 1);
  assert.equal(h.layout.width('left'), 326);
});

function resizerHarness(side) {
  const s = setup();
  const calls = [];
  const layout = { width: () => 300, resize: (...args) => calls.push(args) };
  const node = createResizer(s.dom, side, layout);
  return { ...s, node, calls };
}

test('borde: teclado con flechas, Inicio y Fin según el lado', () => {
  const left = resizerHarness('left'), right = resizerHarness('right');
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End', 'a']) left.node.dispatch('keydown', { key });
  assert.deepEqual(left.calls, [['left', 316, true], ['left', 284, true], ['left', 200, true], ['left', 380, true]]);
  right.node.dispatch('keydown', { key: 'ArrowLeft' });
  assert.deepEqual(right.calls, [['right', 316, true]]);
  assert.deepEqual([right.node.getAttribute('role'), right.node.getAttribute('aria-orientation'), right.node.tabIndex], ['separator', 'vertical', 0]);
});

test('borde: arrastre con puntero', () => {
  const h = resizerHarness('right');
  h.node.dispatch('pointermove', { clientX: 10 });
  h.node.dispatch('pointerdown', { clientX: 500, pointerId: 1 });
  h.node.dispatch('pointermove', { clientX: 460 });
  h.node.dispatch('pointerup', { clientX: 450 });
  h.node.dispatch('pointermove', { clientX: 100 });
  assert.deepEqual(h.calls, [['right', 340, false], ['right', 350, true]]);
});

test('encabezado: botones de paneles y aviso de aprobaciones ocultas', () => {
  const s = setup();
  const calls = [], listeners = [];
  const state = { right: true, focused: false };
  const layout = { visible: () => state.right, focused: () => state.focused, toggle: side => calls.push(side), focusMode: () => calls.push('focus'), subscribe: fn => listeners.push(fn) };
  const header = createChatHeader(s.dom, { layout, rename: () => calls.push('rename'), showApprovals: () => calls.push('approvals') });
  const alert = header.root.querySelector('.pending-alert');
  header.pending(2);
  assert.equal(alert.hidden, true);
  state.right = false;
  listeners.forEach(fn => fn());
  assert.equal(alert.hidden, false);
  assert.match(alert.textContent, /2 aprobaciones pendientes/);
  header.pending(1);
  assert.match(alert.textContent, /1 aprobación pendiente/);
  alert.click();
  for (const name of ['.burger', '.focus-toggle', '.control-toggle']) header.root.querySelector(name).click();
  header.title.dispatch('dblclick');
  assert.deepEqual(calls, ['approvals', 'left', 'focus', 'right', 'rename']);
  state.focused = true;
  listeners.forEach(fn => fn());
  assert.equal(header.root.querySelector('.focus-toggle').getAttribute('aria-pressed'), 'true');
  header.pending(0);
  assert.equal(alert.hidden, true);
});

test('historial: sigue el texto que crece solo si el lector está al final', () => {
  const s = setup();
  const history = createChatHistory(s.dom, { type: (node, text) => { node.textContent = text; }, later: () => 0 });
  Object.assign(history.root, { scrollHeight: 1000, clientHeight: 400 });
  history.load(roomFixture());
  history.root.scrollHeight = 1300;
  history.follow();
  assert.equal(history.root.scrollTop, 1300);
  history.root.scrollTop = 100;
  history.root.dispatch('scroll');
  history.follow();
  assert.equal(history.root.scrollTop, 100);
});

test('máquina de escribir: avisa cada vez que el texto crece', () => {
  const { dom } = setup();
  const frames = [], grown = [];
  const type = createTypewriter({ frame: fn => frames.push(fn), instant: () => false, grew: () => grown.push(1) });
  type(dom.h('div'), 'abcd', () => grown.push('fin'));
  while (frames.length) frames.shift()();
  assert.deepEqual(grown, [1, 1, 'fin', 1]);
});

test('historial: el aviso de pregunta pendiente se distingue de otros avisos', () => {
  const s = setup();
  const history = createChatHistory(s.dom, { type: () => {}, later: () => 0 });
  history.load(roomFixture({ messages: [
    { id: 'a', role: 'system', text: 'Fin: la conversación se estaba repitiendo.' },
    { id: 'b', role: 'system', text: 'Orquestador te hizo una pregunta. La mesa espera tu respuesta.' },
  ] }));
  const [plain, waiting] = history.root.querySelectorAll('.sys');
  assert.deepEqual([plain.classList.contains('awaiting'), waiting.classList.contains('awaiting')], [false, true]);
});
