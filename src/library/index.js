/* ライブラリの入口。IndexedDB 版を開き、開けない環境ではメモリ版で動かす（その場合は閉じると消えることを画面で示す）。
 * 別のタブへの変更通知は BroadcastChannel（名前も costumeBuilder. 名前空間）で行う。 */
import { NAMESPACE } from '../core/storage.js';
import { openIdbBackend, LIBRARY_DB } from './backend-idb.js';
import { createMemoryBackend } from './backend-memory.js';
import { createLibraryRepo } from './repo.js';
import { MESSAGES } from './errors.js';

export const LIBRARY_CHANNEL = 'costumeBuilder.library';

/** @returns {Promise<{repo, backend:'indexeddb'|'memory', fallbackReason:string|null, messageJa:string|null}>} */
export async function openLibrary({
  indexedDB = globalThis.indexedDB,
  BroadcastChannel: BC = globalThis.BroadcastChannel,
  dbName = LIBRARY_DB,
  now
} = {}) {
  let backend;
  let fallbackReason = null;
  try {
    backend = await openIdbBackend(indexedDB, { name: dbName });
  } catch (e) {
    if (!e || !e.reason) throw e; // 名前空間の防壁など、プログラムの誤りはそのまま知らせる
    backend = createMemoryBackend();
    fallbackReason = e.reason;
  }
  let channel = null;
  if (typeof BC === 'function' && LIBRARY_CHANNEL.startsWith(NAMESPACE)) {
    try { channel = new BC(LIBRARY_CHANNEL); } catch { channel = null; }
  }
  const repo = createLibraryRepo(backend, { channel, ...(now ? { now } : {}) });
  return {
    repo,
    backend: backend.kind,
    fallbackReason,
    messageJa: fallbackReason ? MESSAGES.unavailable + ' いまはこの画面を閉じると消える一時的な保存になっています。' : null
  };
}

export * from './entry.js';
export { createLibraryRepo } from './repo.js';
export { createMemoryBackend } from './backend-memory.js';
export { LIBRARY_DB, LIBRARY_DB_VERSION } from './backend-idb.js';
export { MESSAGES, LibraryError } from './errors.js';
export { persistenceState, requestPersistence, originEstimate } from './persist.js';
