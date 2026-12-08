// Geometría del mayordomo como nubes de puntos [x, y].
const SPACING = 2.6;

const bezier = (points, t) => {
  if (points.length === 1) return points[0];
  const next = points.slice(1).map(([x, y], i) => [points[i][0] + (x - points[i][0]) * t, points[i][1] + (y - points[i][1]) * t]);
  return bezier(next, t);
};

// El polígono de control sobrestima el largo: nunca quedan huecos mayores que el espaciado.
function curve(...points) {
  const length = points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
  const steps = Math.max(1, Math.ceil(length / SPACING));
  return Array.from({ length: steps + 1 }, (_, i) => bezier(points, i / steps));
}

const ring = (cx, cy, rx, ry) => {
  const steps = Math.ceil(Math.PI * (rx + ry) / SPACING);
  return Array.from({ length: steps }, (_, i) => {
    const angle = i / steps * Math.PI * 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
};

const squared = value => Math.sign(value) * Math.abs(value) ** 0.85;

export function headPoint({ x, y }) {
  const taper = 1 - 0.15 * Math.max(0, y) ** 2;
  return { x: squared(x) * 0.98 * taper, y: y * 1.03 };
}

const HAT = [
  ...curve([-21, -42], [-23, -70]), ...curve([-23, -70], [0, -76], [23, -70]), ...curve([23, -70], [21, -42]),
  ...ring(0, -41, 36, 6), ...curve([-21, -50], [0, -46], [21, -50]),
];
export const hatDots = () => HAT;

export const monocleDots = sway => [
  ...ring(-15, -10, 13, 13), ...curve([-27, -6], [-40 + sway, 8], [-34 + sway, 28], [-29 + sway, 46]),
];

export const browDots = brow => [-15, 14].flatMap(x => {
  const lean = x < 0 ? 1 : -1;
  return curve([x - 7, -27 - brow * lean / 2], [x + 7, -27 + brow * lean / 2]);
});

function mustacheSide(side, curl) {
  const tip = [side * 30, 12 - curl];
  const upper = [[0, 11], [side * 8, 4], [side * 19, 13], tip];
  const lower = [[0, 15], [side * 8, 22], [side * 22, 24 - curl / 2], tip];
  return Array.from({ length: 15 }, (_, i) => curve(bezier(upper, i / 14), bezier(lower, i / 14))).flat();
}

export const mustacheDots = curl => [...mustacheSide(-1, curl), ...mustacheSide(1, curl)];
