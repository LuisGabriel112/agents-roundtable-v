// Orden y rutas del listado de archivos de la sala.
const PAGE = /\.html?$/i;
const inOrder = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });

export const fileHref = (roomId, root, path) => `/api/rooms/${roomId}/files/${root}/${path.split('/').map(encodeURIComponent).join('/')}`;

export const interfacesOf = roots => roots
  .flatMap(({ files }, root) => files.filter(path => PAGE.test(path)).map(path => ({ root, path })))
  .sort((a, b) => inOrder(a.path, b.path));

export function foldersOf(files) {
  const folders = new Map();
  for (const path of files) {
    const cut = path.lastIndexOf('/');
    const folder = path.slice(0, Math.max(0, cut));
    folders.set(folder, [...folders.get(folder) ?? [], path.slice(cut + 1)]);
  }
  return [...folders].sort(([a], [b]) => inOrder(a, b)).map(([folder, names]) => [folder, names.sort(inOrder)]);
}
