// Mayordomo digital: cabeza, sombrero, monóculo con cadena y bigote de puntos.
import { fitCanvas, clearCanvas } from './surface.js';
import { headPoint, hatDots, monocleDots, browDots, mustacheDots } from './butlerShapes.js';
import { poseFor, effectDots } from './mascotMotion.js';

const POINTS = 520;
const EXPRESSIONS = {
  idle: { eye: 7, brow: 0, curl: 0, speed: 0.00018, jitter: 0.015, pulse: 0 },
  listening: { eye: 8, brow: -2, curl: 1, speed: 0.00022, jitter: 0.02, pulse: 0.045 },
  thinking: { eye: 5, brow: 2, curl: 0, speed: 0.0006, jitter: 0.14, pulse: 0 },
  executing: { eye: 6, brow: 0, curl: 1, speed: 0.0012, jitter: 0.09, pulse: 0.02 },
  waiting: { eye: 10, brow: -5, curl: 0, speed: 0.0003, jitter: 0.03, pulse: 0.025 },
  error: { eye: 6, brow: 6, curl: -5, speed: 0.0001, jitter: 0.06, pulse: 0 },
  done: { eye: 2, brow: -3, curl: 6, speed: 0.0004, jitter: 0.02, pulse: 0.03 },
};
export const expressionFor = mood => EXPRESSIONS[mood] ?? EXPRESSIONS.idle;

// Espiral de Fibonacci: reparte puntos uniformes sobre una esfera.
const SPHERE = Array.from({ length: POINTS }, (_, i) => {
  const y = 1 - 2 * (i + 0.5) / POINTS, radius = Math.sqrt(1 - y * y), angle = i * 2.39996323;
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
});

const isBlinking = time => time % 4300 > 4100;

function paintBody(context, noise, look, time) {
  const turn = time * look.speed, cos = Math.cos(turn), sin = Math.sin(turn);
  const swell = 1 + look.pulse * Math.sin(time / 260);
  SPHERE.forEach(({ x, y, z }, i) => {
    const depth = z * cos - x * sin;
    const radius = 42 * swell * (1 + look.jitter * noise(i * 0.17, time / 700));
    context.globalAlpha = 0.18 + (depth + 1) * 0.3;
    const head = headPoint({ x: x * cos + z * sin, y });
    context.fillRect(head.x * radius, head.y * radius, 1.2, 1.2);
  });
  context.globalAlpha = 1;
}

const paintDots = (context, dots, size) => {
  for (const [x, y] of dots) context.fillRect(x - size / 2, y - size / 2, size, size);
};

function paintEyes(context, look, open) {
  for (const x of [-15, 14]) {
    context.beginPath();
    context.ellipse(x, -10, 3.2, Math.max(1, open ? look.eye : 1), 0, 0, Math.PI * 2);
    context.fill();
  }
}

function paintAttire(context, look, time) {
  paintDots(context, hatDots(), 1.8);
  paintDots(context, monocleDots(Math.sin(time / 900) * 3), 1.8);
  paintDots(context, browDots(look.brow), 1.8);
  paintDots(context, mustacheDots(look.curl), 1.4);
}

function paintButler(context, noise, look, time) {
  paintBody(context, noise, look, time);
  paintEyes(context, look, !isBlinking(time));
  paintAttire(context, look, time);
}

// Los adornos van fuera del giro: la inclinación es de la cabeza, no del entorno.
function paintScene(context, noise, current, time, pose) {
  context.save();
  context.rotate(pose.tilt);
  paintButler(context, noise, expressionFor(current), time);
  context.restore();
  for (const [x, y, size] of effectDots(current, time)) paintDots(context, [[x, y]], size);
}

export function createMascot({ canvas, noise, mood, ratio }) {
  function draw(time) {
    const { context, width, height } = fitCanvas(canvas, ratio);
    const current = mood(), pose = poseFor(current, time), scale = Math.min(width / 110, height / 140);
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2 + pose.dx * scale, height * 0.58 + pose.dy * scale);
    context.scale(scale, scale);
    context.fillStyle = '#f5f5f5';
    paintScene(context, noise, current, time, pose);
    context.restore();
  }
  return { decorative: false, draw, clear: () => clearCanvas(canvas) };
}
