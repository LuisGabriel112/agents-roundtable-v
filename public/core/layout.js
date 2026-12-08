// Reglas puras de las tres columnas: anchos, límites y cuándo un panel pasa a cajón.
export const PANELS = {
  left: { min: 200, max: 380, width: 'leftWidth', hidden: 'collapsed', label: 'navegación' },
  right: { min: 280, max: 480, width: 'rightWidth', hidden: 'rightHidden', label: 'control de agentes' },
};
const MIN_CHAT = 560;
const NARROW = 820;

export const clampWidth = (side, width, room = Infinity) =>
  Math.floor(Math.max(PANELS[side].min, Math.min(width, PANELS[side].max, room)));

export const roomFor = (viewport, otherWidth) => viewport - MIN_CHAT - otherWidth;

const rightColumn = (preferences, room) => (preferences.rightHidden ? 0 : clampWidth('right', preferences.rightWidth, room));

export function resolveLayout(preferences, viewport) {
  const leftOverlay = viewport <= NARROW;
  const showLeft = !leftOverlay && !preferences.collapsed;
  const spare = roomFor(viewport, showLeft ? PANELS.left.min : 0);
  // Antes que dejar el chat sin ancho útil, el panel derecho flota sobre él.
  const rightOverlay = leftOverlay || spare < PANELS.right.min;
  const right = rightOverlay ? 0 : rightColumn(preferences, spare);
  const left = showLeft ? clampWidth('left', preferences.leftWidth, roomFor(viewport, right)) : 0;
  return { left, right, leftOverlay, rightOverlay };
}
