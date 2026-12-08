// Archivos de las carpetas de una sala: listado acotado y vista previa sin acceso a la Mesa.
import { readdir, readFile, realpath } from 'node:fs/promises';
import { basename, extname, isAbsolute, join, relative, sep } from 'node:path';

const DISK = { readdir, readFile, realpath };
const LISTING = { fs: DISK, hidden: [], limit: 800, depth: 8 };
const SKIPPED = new Set(['node_modules', '__pycache__', 'venv']);
const SECRET = /\.(env|pem|key|pfx|p12|keystore)$|^id_(rsa|ed25519)|(secret|credential).*\.(json|ya?ml|txt|ini|toml)$/i;
const TYPES = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', woff2: 'font/woff2',
};
const TEXT = /^$|^\.(md|txt|ts|tsx|jsx|py|rs|go|java|cs|c|h|cpp|sh|cmd|bat|ps1|sql|xml|csv|log|yml|yaml|toml|ini|feature|php|rb|swift|kt|vue)$/;
const BINARY = 'application/octet-stream';
// Sin «allow-same-origin» la página queda en un origen opaco: no puede leer la Mesa ni enviarle órdenes.
export const PREVIEW_POLICY = "sandbox allow-scripts; default-src 'self' 'unsafe-inline' data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'";

const notFound = () => Object.assign(new Error('Archivo no disponible.'), { status: 404 });
export const isVisible = name => !name.startsWith('.') && !SKIPPED.has(name.toLowerCase()) && !SECRET.test(name);

function inside(parent, child) {
  const path = relative(parent, child);
  return !path.startsWith('..') && !isAbsolute(path);
}

const isReserved = (path, hidden) => hidden.some(folder => inside(folder, path));
const realOrSame = (fs, path) => fs.realpath(path).catch(() => path);
const realAll = (fs, paths) => Promise.all(paths.map(path => realOrSame(fs, path)));

async function readLevel({ fs, base, hidden }, folder) {
  const entries = await fs.readdir(join(base, folder), { withFileTypes: true }).catch(() => []);
  const allowed = entries.filter(entry => isVisible(entry.name) && !isReserved(join(base, folder, entry.name), hidden));
  const pathsOf = wanted => allowed.filter(wanted).map(entry => (folder ? folder + '/' : '') + entry.name);
  // Los enlaces simbólicos no son ni archivo ni carpeta aquí: quedan fuera del listado.
  return { files: pathsOf(entry => entry.isFile()), folders: pathsOf(entry => entry.isDirectory()) };
}

// Por niveles: si hay que recortar, sobreviven los archivos más cercanos a la raíz.
async function walkLevels(walk, { limit, depth }) {
  const files = [];
  let level = [''];
  for (let deep = 0; level.length && deep < depth && files.length <= limit; deep++) {
    const found = await Promise.all(level.map(folder => readLevel(walk, folder)));
    files.push(...found.flatMap(result => result.files));
    level = found.flatMap(result => result.folders);
  }
  return { files, pending: level.length > 0 };
}

export async function listFiles(root, options = {}) {
  const { fs, hidden, limit, depth } = { ...LISTING, ...options };
  const walk = { fs, base: await realOrSame(fs, root), hidden: await realAll(fs, hidden) };
  const { files, pending } = await walkLevels(walk, { limit, depth });
  return { files: files.slice(0, limit), truncated: pending || files.length > limit };
}

export const listProject = async (roots, options) => ({
  roots: await Promise.all(roots.map(async root => ({ name: basename(root) || root, path: root, ...await listFiles(root, options) }))),
});

export function contentType(path) {
  const extension = extname(path).toLowerCase();
  const known = TYPES[extension.slice(1)] ?? (TEXT.test(extension) ? 'text/plain' : null);
  return known ? known + '; charset=utf-8' : BINARY;
}

function decodeSegment(segment) {
  try { return decodeURIComponent(segment); }
  catch { return ''; }
}

function decodeParts(encoded) {
  const parts = encoded.split('/').map(decodeSegment);
  if (parts.some(part => !part || /[\\/:\0]/.test(part) || !isVisible(part))) throw notFound();
  return parts;
}

// Se revisa la ruta real: un enlace o un nombre corto de Windows (ENV~1) no debe saltarse el filtro.
const isAllowed = (base, real, hidden) => inside(base, real) && relative(base, real).split(sep).every(isVisible) && !isReserved(real, hidden);

export async function resolveFile(root, encoded, { fs = DISK, hidden = [] } = {}) {
  const parts = decodeParts(encoded);
  const target = join(root, ...parts);
  const [base, real] = await Promise.all([fs.realpath(root), fs.realpath(target)]);
  if (!isAllowed(base, real, await realAll(fs, hidden))) throw notFound();
  return real;
}

const downloadHeader = file => ({ 'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(basename(file)) });

export async function sendPreview(res, { root, path, fs = DISK, hidden = [] }) {
  const file = await resolveFile(root, path, { fs, hidden });
  const body = await fs.readFile(file);
  const type = contentType(file);
  res.setHeader('Content-Security-Policy', PREVIEW_POLICY);
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, ...(type === BINARY ? downloadHeader(file) : {}) }).end(body);
}
