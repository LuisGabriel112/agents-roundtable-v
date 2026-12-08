// Cómo se refresca la pantalla cuando cambia la sala o la configuración.
const IDLE_STATUS = 'Asistente de desarrollo';

function showEmpty({ root, header, composer, deck, history }) {
  root.classList.add('no-room');
  header.title.textContent = 'Sin salas';
  header.status.textContent = 'Crea una con «Nuevo chat»';
  header.pending(0);
  history.load({ id: null, messages: [] });
  composer.setRoom(null);
  deck.update(null, null);
}

function showRun({ header, composer, panels }, room) {
  header.status.textContent = room.running ? room.status || 'Debatiendo…' : IDLE_STATUS;
  composer.setRunning(!!room.running);
  panels.room.update(room);
}

function roomUpdates(screen) {
  const { root, header, deck, operations, panels } = screen;
  const run = room => showRun(screen, room);
  return {
    run,
    room(room, limits) {
      root.classList.remove('no-room');
      header.title.textContent = room.name;
      deck.update(room, limits);
      operations.update(room);
      header.pending(panels.approvals.count());
      panels.agents.speaking(room.draft?.agentId ?? null);
      run(room);
    },
    empty: () => showEmpty(screen),
  };
}

export const createViewUpdates = screen => ({
  ...roomUpdates(screen),
  speaking: id => screen.panels.agents.speaking(id),
  config(config) {
    screen.sidebar.setMode(config.real ? 'Modo real' : 'Demo', config.real);
    screen.panels.agents.setConfig(config);
    screen.customization.setConfig(config);
  },
});
