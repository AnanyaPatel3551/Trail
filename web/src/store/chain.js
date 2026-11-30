export const GENESIS_HASH = 'GENESIS';

function getSubtleCrypto() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto subtle API is unavailable');
  }
  return subtle;
}

function toHex(buffer) {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function canonicalEntryPayload(entry, prevHash) {
  return JSON.stringify({
    id: entry.id,
    seq: Number(entry.seq) || 0,
    time: entry.time || '',
    lat: entry.lat ?? null,
    lng: entry.lng ?? null,
    place: entry.place ?? null,
    stopMinutes: Number(entry.stopMinutes) || 0,
    type: entry.type || 'other',
    orderId: entry.orderId ?? null,
    amount:
      entry.amount !== null && entry.amount !== undefined
        ? Number(entry.amount)
        : null,
    transcript: entry.transcript || '',
    lang: entry.lang || 'hi-IN',
    source: entry.source || 'rules',
    confirmed: Boolean(entry.confirmed),
    prevHash,
  });
}

export async function computeEntryHash(entry, prevHash) {
  const payload = canonicalEntryPayload(entry, prevHash);
  const encoded = new TextEncoder().encode(payload);
  const digest = await getSubtleCrypto().digest('SHA-256', encoded);
  return toHex(digest);
}

export function getSealCode(hash) {
  if (!hash || typeof hash !== 'string') return '#0000';
  return `#${hash.slice(0, 4).toUpperCase()}`;
}

export async function createChainedEntry(fields, prevHash = GENESIS_HASH) {
  const normalized = {
    id: fields.id,
    seq: Number(fields.seq) || 1,
    time: fields.time,
    lat: fields.lat ?? null,
    lng: fields.lng ?? null,
    place: fields.place ?? null,
    stopMinutes: Number(fields.stopMinutes) || 0,
    type: fields.type || 'other',
    orderId: fields.orderId ?? null,
    amount:
      fields.amount !== null && fields.amount !== undefined
        ? Number(fields.amount)
        : null,
    transcript: fields.transcript || '',
    lang: fields.lang || 'hi-IN',
    source: fields.source || 'rules',
    confirmed: Boolean(fields.confirmed),
  };

  const hash = await computeEntryHash(normalized, prevHash);

  return {
    ...normalized,
    prevHash,
    hash,
    serverStamp: fields.serverStamp ?? 'pending',
  };
}

export async function verifyChain(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { ok: true, brokenAt: null };
  }

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const expectedPrev = i === 0 ? GENESIS_HASH : entries[i - 1].hash;

    if (entry.prevHash !== expectedPrev) {
      return { ok: false, brokenAt: i };
    }

    const expectedHash = await computeEntryHash(entry, entry.prevHash);
    if (entry.hash !== expectedHash) {
      return { ok: false, brokenAt: i };
    }
  }

  return { ok: true, brokenAt: null };
}
