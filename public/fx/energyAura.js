// Aura ascendente bajo el compositor: picos irregulares por ruido, nunca ondas periódicas.
import { fitCanvas, clearCanvas } from './surface.js';

const COLUMN = 5;

export function auraHeights(noise, columns, time, level) {
  const seconds = time / 1000;
  return Array.from({ length: columns }, (_, i) => {
    // El tiempo solo entra en el segundo eje: sumarlo a la posición desliza todo el aura de lado.
    const swell = noise(i * 0.045, seconds * 0.23);
    const spike = noise(i * 0.31, seconds * (0.5 + level));
    const flicker = noise(i * 0.9, seconds * (1.6 + level * 2));
    const peak = Math.max(0, spike * 0.8 + swell * 0.5) ** 2;
    return Math.min(1, (0.06 + peak + Math.max(0, flicker) * 0.12) * (0.35 + level * 0.65));
  });
}

// Pico de energía: pie angosto, flancos cóncavos y punta que se desvanece.
function paintSpike(context, x, reach, height) {
  const top = height - Math.max(3, reach * height), waist = height - (height - top) * 0.25;
  const glow = context.createLinearGradient(0, height, 0, top);
  glow.addColorStop(0, `rgba(255,255,255,${0.2 + reach * 0.6})`);
  glow.addColorStop(0.35, `rgba(225,232,240,${0.06 + reach * 0.3})`);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.moveTo(x - COLUMN, height);
  context.quadraticCurveTo(x - 1, waist, x, top);
  context.quadraticCurveTo(x + 1, waist, x + COLUMN, height);
  context.fill();
}

function paintBase(context, width, height, level) {
  context.fillStyle = `rgba(255,255,255,${0.18 + level * 0.2})`;
  context.fillRect(0, height - 4, width, 4);
  context.fillStyle = `rgba(255,255,255,${0.9 + level * 0.1})`;
  context.fillRect(0, height - 2, width, 2);
}

export function createEnergyAura({ canvas, noise, level, ratio }) {
  function draw(time) {
    const { context, width, height } = fitCanvas(canvas, ratio);
    const intensity = level();
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    auraHeights(noise, Math.ceil(width / COLUMN) + 1, time, intensity)
      // Cada pico tiembla alrededor de su sitio: rompe la rejilla sin mover el conjunto.
      .forEach((reach, i) => paintSpike(context, i * COLUMN + noise(i * 0.7, time / 1400) * COLUMN, reach, height));
    paintBase(context, width, height, intensity);
    context.globalCompositeOperation = 'source-over';
  }
  return { decorative: true, draw, clear: () => clearCanvas(canvas) };
}
