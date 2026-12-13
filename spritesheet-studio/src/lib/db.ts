import { Character, Cycle, KeyPose, StudioBackup, UsageEntry } from '../types/studio';

const DB_NAME = 'tsubasa-spritesheet-studio';
const DB_VERSION = 2;
const STORE_CHARS = 'characters';
const STORE_POSES = 'poses';
const STORE_CYCLES = 'cycles';
const STORE_USAGE = 'usage';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CHARS)) {
        db.createObjectStore(STORE_CHARS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_POSES)) {
        db.createObjectStore(STORE_POSES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CYCLES)) {
        db.createObjectStore(STORE_CYCLES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_USAGE)) {
        db.createObjectStore(STORE_USAGE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putItem<T>(storeName: string, item: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(storeName: string, id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listCharacters(): Promise<Character[]> {
  const items = await getAll<Character>(STORE_CHARS);
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveCharacter(char: Character): Promise<void> {
  await putItem(STORE_CHARS, char);
}

export async function removeCharacter(id: string): Promise<void> {
  await deleteItem(STORE_CHARS, id);
  const poses = await listPoses();
  for (const p of poses.filter((x) => x.characterId === id)) {
    await deleteItem(STORE_POSES, p.id);
  }
  for (const c of (await listCycles()).filter((x) => x.characterId === id)) {
    await deleteItem(STORE_CYCLES, c.id);
  }
}

export async function listPoses(): Promise<KeyPose[]> {
  const items = await getAll<KeyPose>(STORE_POSES);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function savePose(pose: KeyPose): Promise<void> {
  await putItem(STORE_POSES, pose);
}

export async function removePose(id: string): Promise<void> {
  await deleteItem(STORE_POSES, id);
}

export async function listCycles(): Promise<Cycle[]> {
  const items = await getAll<Cycle>(STORE_CYCLES);
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveCycle(cycle: Cycle): Promise<void> {
  await putItem(STORE_CYCLES, cycle);
}

export async function removeCycle(id: string): Promise<void> {
  await deleteItem(STORE_CYCLES, id);
}

export async function listUsage(): Promise<UsageEntry[]> {
  return getAll<UsageEntry>(STORE_USAGE);
}

export async function addUsage(entry: UsageEntry): Promise<void> {
  await putItem(STORE_USAGE, entry);
}

export async function exportBackup(): Promise<StudioBackup> {
  const [characters, poses, cycles, usage] = await Promise.all([listCharacters(), listPoses(), listCycles(), listUsage()]);
  return {
    version: 1,
    exportedAt: Date.now(),
    characters,
    poses,
    cycles,
    usage,
  };
}

export async function importBackup(backup: StudioBackup): Promise<void> {
  if (backup.version !== 1 || !Array.isArray(backup.characters) || !Array.isArray(backup.poses)) {
    throw new Error('Fitxer de còpia invàlid.');
  }
  for (const c of backup.characters) await putItem(STORE_CHARS, c);
  for (const p of backup.poses) await putItem(STORE_POSES, p);
  for (const c of backup.cycles ?? []) await putItem(STORE_CYCLES, c);
  for (const u of backup.usage ?? []) await putItem(STORE_USAGE, u);
}
