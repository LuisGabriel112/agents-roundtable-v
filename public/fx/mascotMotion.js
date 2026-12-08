// Pose y adornos de la mascota por estado; todo sale del tiempo, sin memoria entre cuadros.
const wave = (time, period) => Math.sin(time / period * Math.PI * 2);
const phase = (time, period) => (time % period) / period;
const spread = (count, build) => Array.from({ length: count }, (_, i) => build(i));

const POSES = {
  idle: time => ({ dy: wave(time, 6900) * 3 }),
  listening: time => ({ dy: wave(time, 5000) * 1.5, tilt: 0.08 + wave(time, 2400) * 0.02 }),
  thinking: time => ({ dx: wave(time, 3600) * 2, tilt: wave(time, 3600) * 0.07 }),
  executing: time => ({ dy: -Math.abs(wave(time, 900)) * 3 }),
  waiting: time => ({ tilt: wave(time, 2600) * 0.1 }),
  // Sacudida corta con pausas: continua se lee como fallo de dibujo.
  error: time => ({ dy: 3, dx: time % 2200 < 500 ? wave(time, 125) * 4 : 0 }),
  done: time => ({ dy: -Math.abs(wave(time, 1200)) * 5 }),
};
export const poseFor = (mood, time) => ({ dx: 0, dy: 0, tilt: 0, ...(POSES[mood] ?? POSES.idle)(time) });

const soundWaves = time => [-1, 1].flatMap(side => spread(2, ring => {
  const reach = phase(time + ring * 600, 1200);
  return spread(7, i => {
    const angle = (i - 3) * 0.16;
    return [side * (40 + reach * 13) * Math.cos(angle * 0.5), -8 + Math.sin(angle) * (18 + reach * 8), 2 - reach * 1.2];
  });
}).flat());

const thoughtTrail = time => spread(3, i => {
  const swell = Math.max(0, wave(time - i * 260, 1400));
  return [36 + i * 7, -50 - i * 10 - swell * 2, 2 + i * 0.6 + swell * 2];
});

// Cometa bajo el bigote: la cola se adelgaza para marcar el sentido del giro.
const orbit = time => spread(16, i => {
  const angle = time / 220 - i * 0.2;
  return [Math.cos(angle) * 50, 40 + Math.sin(angle) * 12, 3 - i * 0.16];
});

const QUESTION = [[-5, -5], [-3, -8], [0, -9], [3, -8], [5, -5], [4, -2], [1, 0], [0, 3], [0, 9]];
const question = time => QUESTION.map(([x, y]) => [44 + x, -52 + y + wave(time, 1100) * 4, 2.4]);

const DROP = [[0, -4], [-1, -2], [1, -2], [-2, 0], [2, 0], [-2, 2], [2, 2], [0, 3]];
const sweatDrop = time => {
  const fall = phase(time, 1400);
  return DROP.map(([x, y]) => [41 + x, -38 + y + fall * fall * 34, 2]);
};

const SPARKS = [[-44, -48], [43, -56], [-46, 24], [45, 18]];
const sparkles = time => SPARKS.flatMap(([x, y], i) => {
  const reach = 1 + Math.abs(wave(time + i * 230, 1300)) * 5;
  return [[x, y], [x - reach, y], [x + reach, y], [x, y - reach], [x, y + reach]].map(([px, py]) => [px, py, 1.8]);
});

const EFFECTS = { listening: soundWaves, thinking: thoughtTrail, executing: orbit, waiting: question, error: sweatDrop, done: sparkles };
export const effectDots = (mood, time) => EFFECTS[mood]?.(time) ?? [];
