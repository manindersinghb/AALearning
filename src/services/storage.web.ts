import { AppState, restoreState } from '../data/model';
import { getDatabase, readValue } from './database.web';
export async function loadState() { return restoreState(await readValue('state', 'app')); }
export async function saveState(state: AppState) {
  const db = await getDatabase();
  await new Promise<void>((resolve, reject) => {
    // Profile metadata and its audio blobs disappear in the same transaction.
    const tx = db.transaction(['state', 'recordings'], 'readwrite');
    const store = tx.objectStore('state');
    const request = store.get('app');
    request.onsuccess = () => {
      const previous = request.result as AppState | undefined;
      const kept = new Set(state.recordings.map(r => r.uri));
      for (const recording of previous?.recordings ?? []) {
        if (!kept.has(recording.uri) && recording.uri.startsWith('idb:')) tx.objectStore('recordings').delete(recording.uri.slice(4));
      }
      store.put(state, 'app');
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Local save failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('Local save was interrupted.'));
  });
}
