// Aplica la distribución sobre la raíz. Ocultar es solo CSS: nada se desmonta ni se reconecta.
import { PANELS, resolveLayout, roomFor, clampWidth } from '../core/layout.js';

const SIDES = ['left', 'right'];
const other = side => (side === 'left' ? 'right' : 'left');

function paint(root, preferences, current) {
  for (const side of SIDES) {
    const overlay = current[side + 'Overlay'];
    root.style.setProperty('--' + side, current[side] + 'px');
    root.classList.toggle(side + '-overlay', overlay);
    root.classList.toggle(side + '-hidden', !overlay && preferences[PANELS[side].hidden]);
    if (!overlay) root.classList.remove('drawer-' + side);
  }
}

function createState(root, { preferences, viewport }) {
  const listeners = [];
  const state = { current: resolveLayout(preferences, viewport()) };
  state.visible = side => (state.current[side + 'Overlay'] ? root.classList.contains('drawer-' + side) : state.current[side] > 0);
  state.notify = () => listeners.forEach(listener => listener());
  state.subscribe = listener => listeners.push(listener);
  state.apply = () => {
    state.current = resolveLayout(preferences, viewport());
    paint(root, preferences, state.current);
    state.notify();
  };
  return state;
}

function createDrawers(root, state) {
  const set = (side, open) => {
    root.classList.toggle('drawer-' + side, open);
    if (open) root.classList.remove('drawer-' + other(side));
    state.notify();
  };
  return { set, closeDrawers: () => SIDES.forEach(side => set(side, false)) };
}

function createToggles({ change }, state, drawers) {
  const toggle = side => {
    if (state.current[side + 'Overlay']) return drawers.set(side, !state.visible(side));
    change({ [PANELS[side].hidden]: state.visible(side) });
  };
  const focused = () => !SIDES.some(state.visible);
  const focusMode = () => {
    const hide = !focused();
    drawers.closeDrawers();
    change({ collapsed: hide, rightHidden: hide });
  };
  return { toggle, focused, focusMode, open: side => { if (!state.visible(side)) toggle(side); } };
}

function createResize({ preferences, viewport, change }, state) {
  return function resize(side, wanted, commit = false) {
    const room = roomFor(viewport(), state.current[other(side)]);
    preferences[PANELS[side].width] = clampWidth(side, wanted, room);
    if (commit) change({});
    else state.apply();
  };
}

export function createPanelLayout(root, deps) {
  const state = createState(root, deps);
  const drawers = createDrawers(root, state);
  root.addEventListener('keydown', event => { if (event.key === 'Escape') drawers.closeDrawers(); });
  return {
    apply: state.apply, subscribe: state.subscribe, visible: state.visible,
    width: side => state.current[side],
    closeDrawers: drawers.closeDrawers,
    resize: createResize(deps, state),
    ...createToggles(deps, state, drawers),
  };
}
