// Recordings saved on this device (IndexedDB). Audio is kept apart so text saves stay small.
let opened;
function db() {
  return opened ??= new Promise((ok, no) => {
    const r = indexedDB.open('saurara', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('items', { keyPath: 'id' });
      r.result.createObjectStore('audio');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function run(mode, work) {
  const tx = (await db()).transaction(['items', 'audio'], mode);
  const req = work(tx.objectStore('items'), tx.objectStore('audio'));
  return new Promise((ok, no) => {
    tx.oncomplete = () => ok(req?.result);
    tx.onabort = tx.onerror = () => no(tx.error);
  });
}
export const list = async () =>
  (await run('readonly', (i) => i.getAll())).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const get = (id) => run('readonly', (i) => i.get(id));
export const getAudio = (id) => run('readonly', (_, a) => a.get(id));
export const save = (item) => run('readwrite', (i) => { i.put(item); });
// Changes one recording as it stands now, so that two things working on it at once do not undo each other.
export const update = (id, change) => run('readwrite', (i) => {
  const r = i.get(id);
  r.onsuccess = () => { if (r.result) { change(r.result); i.put(r.result); } };
});
export const create = (item, wav) => run('readwrite', (i, a) => { i.put(item); a.put(wav, item.id); });
export const remove = (id) => run('readwrite', (i, a) => { i.delete(id); a.delete(id); });
