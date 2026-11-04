import * as SQLite from 'expo-sqlite';
import { AppState, restoreState } from '../data/model';
import { deleteRecordingFile } from './recordings';
let database: Promise<SQLite.SQLiteDatabase> | undefined;
async function getDatabase() {
  if (!database) database = (async () => {
    const db = await SQLite.openDatabaseAsync('aa-learning.db');
    await db.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS recording_deletions (uri TEXT PRIMARY KEY NOT NULL);');
    return db;
  })().catch(error => { database = undefined; throw error; });
  return database;
}
export async function loadState() {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM app_state WHERE id = 1');
  return restoreState(row ? JSON.parse(row.data) : null);
}
export async function saveState(state: AppState) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM app_state WHERE id = 1');
    const previous = row ? restoreState(JSON.parse(row.data)) : undefined;
    const kept = new Set(state.recordings.map(r => r.uri));
    for (const recording of previous?.recordings ?? []) {
      if (!kept.has(recording.uri)) await db.runAsync('INSERT OR IGNORE INTO recording_deletions (uri) VALUES (?)', recording.uri);
    }
    await db.runAsync('INSERT INTO app_state (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data', JSON.stringify(state));
  });
  // Persist cleanup work before touching files; interrupted deletions retry on save/reopen.
  for (const item of await db.getAllAsync<{ uri: string }>('SELECT uri FROM recording_deletions')) {
    await deleteRecordingFile(item.uri);
    await db.runAsync('DELETE FROM recording_deletions WHERE uri = ?', item.uri);
  }
}
