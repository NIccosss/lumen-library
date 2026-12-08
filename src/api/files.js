async function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('lumen-demo-files', 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore('files', { autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('files', mode);
      const request = action(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const saveFile = (file) => run('readwrite', (store) => store.add(file));
export const getFile = (id) => run('readonly', (store) => store.get(id));

export async function removeFiles(...ids) {
  await Promise.allSettled(
    ids
      .filter(Boolean)
      .map((id) => run('readwrite', (store) => store.delete(id))),
  );
}
