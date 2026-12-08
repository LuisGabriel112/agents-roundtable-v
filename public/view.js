// Distribución de la pantalla: navegación, chat y control de agentes.
import { createChat, createPanels, createSide } from './viewParts.js';
import { createViewUpdates } from './viewUpdates.js';
import { createCustomization } from './components/agentCustomization.js';
import { createAgentDeck } from './components/agentDeck.js';
import { createOperations } from './components/operationsPanel.js';
import { createPanelLayout } from './components/panelLayout.js';
import { createResizer } from './components/panelResizer.js';
import { createChatHeader } from './components/chatHeader.js';
import { iconNode } from './ui/icons.js';

function createWorkArea(dom, deps, links) {
  const { state, env } = deps;
  const customization = createCustomization(dom, { save: (agentId, patch) => env.api.patchAgent(state.room.id, agentId, patch) });
  const panels = createPanels(dom, deps, customization);
  const deck = createAgentDeck(dom, { now: env.now, customize: engine => { if (state.room) customization.open(state.room, engine); } });
  const chat = createChat(dom, deps, links);
  return { customization, panels, deck, operations: createOperations(dom, panels), ...chat };
}

function chatSection(dom, header, parts) {
  const wave = dom.h('canvas', { className: 'wave', 'aria-hidden': 'true' });
  const aura = dom.h('canvas', { className: 'aura', 'aria-hidden': 'true' });
  const node = dom.h('main', { className: 'chat', 'aria-label': 'Chat' }, wave, aura, header.root, parts.history.root, parts.composer.root);
  return { node, wave, aura };
}

function controlSection(dom, parts, layout) {
  const label = 'Plegar control de agentes';
  const fold = dom.button(iconNode(dom, 'chevron'), () => layout.toggle('right'), { className: 'ghost icon-only', title: label, 'aria-label': label });
  return dom.h('aside', { className: 'control', 'aria-label': 'Control de agentes' },
    dom.h('header', { className: 'control-head' }, dom.h('h2', {}, 'Control de agentes'), fold), parts.deck.root, parts.operations.root);
}

function createFrame(dom, { env, preferences, changePreferences }) {
  const root = dom.h('div', { className: 'app' });
  const layout = createPanelLayout(root, { preferences, change: changePreferences, viewport: env.viewport.width });
  return { root, layout };
}

function linkLayout(links, layout, { operations, history }) {
  links.show = name => { operations.show(name); layout.open('right'); };
  links.closeDrawers = layout.closeDrawers;
  links.home = () => { layout.closeDrawers(); operations.show('approvals'); history.root.focus(); };
  links.toggleSidebar = () => layout.toggle('left');
}

function createScreen(dom, deps) {
  const links = {};
  const { root, layout } = createFrame(dom, deps);
  const parts = createWorkArea(dom, deps, links);
  linkLayout(links, layout, parts);
  const side = createSide(dom, deps, links);
  const header = createChatHeader(dom, {
    layout, showApprovals: () => links.show('approvals'), rename: () => { if (deps.state.room) deps.actions.rename(deps.state.room); },
  });
  return { root, layout, side, header, parts };
}

function mountScreen(dom, { root, layout, side, header, parts }) {
  const chat = chatSection(dom, header, parts);
  const scrim = dom.button('', () => layout.closeDrawers(), { className: 'scrim', tabIndex: -1, 'aria-label': 'Cerrar panel' });
  root.append(side.sidebar.root, chat.node, controlSection(dom, parts, layout), createResizer(dom, 'left', layout),
    createResizer(dom, 'right', layout), scrim, parts.customization.root, parts.panels.files.overlay, ...side.overlays);
  return chat;
}

export function createView(dom, deps) {
  const screen = createScreen(dom, deps);
  const { root, layout, side, header, parts } = screen;
  const chat = mountScreen(dom, screen);
  // El ancho del chat cambia: se sigue la conversación y se repintan los lienzos quietos.
  layout.subscribe(() => { parts.history.follow(); deps.env.effects.redraw(); });

  return {
    root, sidebar: side.sidebar, history: parts.history, composer: parts.composer, deck: parts.deck, arrange: layout.apply,
    ...createViewUpdates({ root, header, sidebar: side.sidebar, ...parts }),
    canvases: () => ({ chatCanvas: chat.wave, sidebarCanvas: side.sidebar.canvas, auraCanvas: chat.aura, mascotCanvas: parts.deck.canvas }),
  };
}
