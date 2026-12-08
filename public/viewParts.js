// Construcción de cada zona de la pantalla con sus dependencias.
import { createSidebar } from './components/sidebar.js';
import { createChatHistory } from './components/chatHistory.js';
import { createComposer } from './components/composer.js';
import { createAttachments } from './components/attachments.js';
import { createApprovalsView } from './components/approvalsView.js';
import { createAgentsView } from './components/agentsView.js';
import { createSettingsView } from './components/settingsView.js';
import { createLogView } from './components/logView.js';
import { createFilesView } from './components/filesView.js';
import { createProjectsDialog, createPreferencesDialog } from './components/appDialogs.js';
import { createMenu } from './ui/menu.js';
import { createTypewriter } from './ui/typewriter.js';

export function createChat(dom, { env, state, actions, typing }, links) {
  const type = createTypewriter({ frame: env.frame, instant: env.instant, grew: () => history.follow() });
  const history = createChatHistory(dom, { type, later: env.later });
  const attachments = createAttachments(dom, {
    upload: env.api.upload, encode: env.encode, preview: env.preview, timeout: env.timeout, status: text => composer.status(text),
  });
  const composer = createComposer(dom, {
    attachments, typing,
    send: message => env.api.post(state.room.id, message),
    actions: { stop: actions.stop, compact: actions.compact, rename: () => actions.rename(state.room), roomSettings: () => links.show('room') },
  });
  return { history, composer };
}

const agentHandlers = ({ state, actions }, customization) => ({
  add: actions.addAgent, patch: actions.patchAgent, remove: actions.removeAgent,
  customize: engine => customization.open(state.room, engine),
});

const settingsHandlers = ({ env, state, actions }) => ({
  save: actions.save, network: actions.network, compact: actions.compact, reset: actions.reset,
  remove: () => actions.remove(state.room),
  folders: extraFolders => env.api.patch(state.room.id, { extraFolders }),
});

export const createPanels = (dom, deps, customization) => ({
  approvals: createApprovalsView(dom, { decide: deps.actions.decide }),
  agents: createAgentsView(dom, { confirm: deps.env.confirm, actions: agentHandlers(deps, customization) }),
  room: createSettingsView(dom, { later: deps.env.later, actions: settingsHandlers(deps) }),
  log: createLogView(dom),
  files: createFilesView(dom, { load: id => deps.env.api.files(id) }),
});

function createDialogs(dom, { env, open, changePreferences }) {
  return {
    projects: createProjectsDialog(dom, { open }),
    settings: createPreferencesDialog(dom, { change: changePreferences, permission: env.permission, requestPermission: env.requestPermission }),
  };
}

function sidebarActions({ env, state, actions, preferences, open }, links, dialogs) {
  return {
    open: actions.guard(id => { links.closeDrawers(); return open(id); }),
    home: () => links.home(),
    projects: actions.guard(async () => dialogs.projects.show(await Promise.all(state.rooms.map(r => env.api.get(r.id))))),
    settings: () => dialogs.settings.show(preferences, state.config ?? {}),
    newChat: actions.newChat, rename: actions.rename, remove: actions.remove,
    toggleSidebar: () => links.toggleSidebar(),
  };
}

export function createSide(dom, deps, links) {
  const { env, library } = deps;
  const menu = createMenu(dom);
  const dialogs = createDialogs(dom, deps);
  const sidebar = createSidebar(dom, {
    library, menu, ask: env.ask, makeId: env.makeId, actions: sidebarActions(deps, links, dialogs),
  });
  return { sidebar, overlays: [menu.root, dialogs.projects.root, dialogs.settings.root] };
}

