export async function requestServerStamp(hash) {
  if (!hash) return 'pending';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'pending';
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('/api/stamp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ hash }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return 'pending';
    const data = await res.json();
    if (data?.hash && data?.serverTime && data?.signature) {
      return {
        hash: data.hash,
        serverTime: data.serverTime,
        signature: data.signature,
      };
    }
    return 'pending';
  } catch {
    return 'pending';
  }
}

export async function verifyServerStamp(stamp) {
  if (!stamp || stamp === 'pending') return { valid: false };
  try {
    const res = await fetch('/api/stamp/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(stamp),
    });
    if (!res.ok) return { valid: false };
    return res.json();
  } catch {
    return { valid: false };
  }
}
