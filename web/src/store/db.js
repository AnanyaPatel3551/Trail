import { openDB } from 'idb';
import { GENESIS_HASH, createChainedEntry } from './chain.js';

const DB_NAME = 'trail-blackbox';
const DB_VERSION = 1;
const STORE_NAME = 'entries';

function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by-seq', 'seq', { unique: true });
      }
    },
  });
}

function sortBySeq(entries) {
  return [...entries].sort((a, b) => (a.seq || 0) - (b.seq || 0));
}

export async function getAllEntries() {
  const db = await getDb();
  const rows = await db.getAllFromIndex(STORE_NAME, 'by-seq');
  return sortBySeq(rows);
}

/**
 * Append-only write: derives next seq and prevHash from the latest stored entry,
 * computes SHA-256 hash, and adds the immutable record.
 */
export async function appendEntry(entryFields) {
  const db = await getDb();
  const existing = sortBySeq(await db.getAllFromIndex(STORE_NAME, 'by-seq'));
  const last = existing[existing.length - 1] || null;
  const seq = last ? last.seq + 1 : 1;
  const prevHash = last ? last.hash : GENESIS_HASH;

  const entry = await createChainedEntry(
    {
      ...entryFields,
      id: entryFields.id || `clip-${Date.now()}-${seq}`,
      seq,
    },
    prevHash
  );

  await db.add(STORE_NAME, entry);
  return entry;
}

/**
 * Seeds initial sample entries only when the append-only store is empty.
 */
export async function seedEntriesIfEmpty(seedTemplates) {
  const db = await getDb();
  const count = await db.count(STORE_NAME);
  if (count > 0) {
    return getAllEntries();
  }

  let prevHash = GENESIS_HASH;
  for (let i = 0; i < seedTemplates.length; i += 1) {
    const item = seedTemplates[i];
    const entry = await createChainedEntry(
      {
        ...item,
        seq: i + 1,
        serverStamp: item.serverStamp ?? 'pending',
      },
      prevHash
    );
    await db.add(STORE_NAME, entry);
    prevHash = entry.hash;
  }

  return getAllEntries();
}

/**
 * Attaches an HMAC serverStamp to a pending entry once back online.
 * Does not modify any hashed entry fields.
 */
export async function attachPendingServerStamp(id, stamp) {
  if (!id || !stamp || stamp === 'pending') return null;
  const db = await getDb();
  const existing = await db.get(STORE_NAME, id);
  if (!existing || existing.serverStamp !== 'pending') return existing || null;
  const updated = { ...existing, serverStamp: stamp };
  await db.put(STORE_NAME, updated);
  return updated;
}

/**
 * Demo-only tamper helper (Settings > Demo Mode): mutates stopMinutes
 * of an older entry without recomputing its hash so chain verification catches it.
 */
export async function demoTamperOldEntry() {
  const db = await getDb();
  const entries = sortBySeq(await db.getAllFromIndex(STORE_NAME, 'by-seq'));
  if (entries.length === 0) return null;

  const target =
    entries.find((e) => e.time === '14:15') ||
    entries[Math.min(3, entries.length - 1)];

  const tampered = {
    ...target,
    stopMinutes: (Number(target.stopMinutes) || 0) + 15,
  };
  await db.put(STORE_NAME, tampered);
  return tampered;
}

/**
 * Demo-only reset helper (Settings > Demo Mode): restores clean seeded chain.
 */
export async function demoResetTape(seedTemplates) {
  const db = await getDb();
  await db.clear(STORE_NAME);
  return seedEntriesIfEmpty(seedTemplates);
}
