import { describe, expect, it } from 'vitest';
import {
  GENESIS_HASH,
  createChainedEntry,
  getSealCode,
  verifyChain,
} from './chain.js';

async function buildSampleChain() {
  const e1 = await createChainedEntry(
    {
      id: 'clip-1',
      seq: 1,
      time: '09:18',
      lat: 12.9345,
      lng: 77.6266,
      place: 'Empire Restaurant, Koramangala',
      stopMinutes: 14,
      type: 'waiting',
      orderId: '3892',
      amount: 45,
      transcript: 'Empire Restaurant pe 14 minute wait',
      lang: 'hi-IN',
      source: 'rules',
      confirmed: true,
    },
    GENESIS_HASH
  );

  const e2 = await createChainedEntry(
    {
      id: 'clip-2',
      seq: 2,
      time: '11:30',
      lat: 12.9121,
      lng: 77.6446,
      place: 'HSR Layout Sector 2',
      stopMinutes: 0,
      type: 'penalty',
      orderId: '4105',
      amount: 120,
      transcript: 'App ne 120 rupaye penalty kaat li',
      lang: 'hi-IN',
      source: 'rules',
      confirmed: true,
    },
    e1.hash
  );

  const e3 = await createChainedEntry(
    {
      id: 'clip-3',
      seq: 3,
      time: '14:15',
      lat: 12.9341,
      lng: 77.6213,
      place: 'Meghana Foods, Koramangala',
      stopMinutes: 22,
      type: 'waiting',
      orderId: '4417',
      amount: 60,
      transcript: 'Meghana Foods mein 22 minute ruka hoon',
      lang: 'hi-IN',
      source: 'llm',
      confirmed: true,
    },
    e2.hash
  );

  const e4 = await createChainedEntry(
    {
      id: 'clip-4',
      seq: 4,
      time: '14:38',
      lat: 12.9226,
      lng: 77.6174,
      place: 'A2B Veg, Madiwala',
      stopMinutes: 10,
      type: 'waiting',
      orderId: '4489',
      amount: 0,
      transcript: 'Madiwala A2B pe 10 minute wait',
      lang: 'hi-IN',
      source: 'rules',
      confirmed: true,
    },
    e3.hash
  );

  return [e1, e2, e3, e4];
}

describe('SHA-256 tamper-evident chain', () => {
  it('verifies an empty chain and a valid multi-entry GENESIS chain', async () => {
    expect(await verifyChain([])).toEqual({ ok: true, brokenAt: null });

    const chain = await buildSampleChain();
    expect(chain[0].prevHash).toBe('GENESIS');
    expect(chain[1].prevHash).toBe(chain[0].hash);
    expect(getSealCode(chain[0].hash)).toBe(`#${chain[0].hash.slice(0, 4).toUpperCase()}`);

    expect(await verifyChain(chain)).toEqual({ ok: true, brokenAt: null });
  });

  it('fails at the exact index when an entry duration is secretly edited', async () => {
    const chain = await buildSampleChain();
    const tampered = chain.map((entry, idx) =>
      idx === 2 ? { ...entry, stopMinutes: 37 } : entry
    );

    expect(await verifyChain(tampered)).toEqual({ ok: false, brokenAt: 2 });
  });

  it('fails at index 0 when the first entry is tampered or lacks GENESIS prevHash', async () => {
    const chain = await buildSampleChain();
    const wrongGenesis = [{ ...chain[0], prevHash: '0000' }, ...chain.slice(1)];
    expect(await verifyChain(wrongGenesis)).toEqual({ ok: false, brokenAt: 0 });

    const editedFirst = [{ ...chain[0], amount: 999 }, ...chain.slice(1)];
    expect(await verifyChain(editedFirst)).toEqual({ ok: false, brokenAt: 0 });
  });

  it('fails when prevHash link between entries is broken', async () => {
    const chain = await buildSampleChain();
    const brokenLink = chain.map((entry, idx) =>
      idx === 1 ? { ...entry, prevHash: 'deadbeef' } : entry
    );
    expect(await verifyChain(brokenLink)).toEqual({ ok: false, brokenAt: 1 });
  });

  it('keeps chain valid when serverStamp is attached later after coming online', async () => {
    const chain = await buildSampleChain();
    const stamped = chain.map((entry) => ({
      ...entry,
      serverStamp: {
        hash: entry.hash,
        serverTime: '2026-11-30T10:00:00.000Z',
        signature: 'abc123',
      },
    }));
    expect(await verifyChain(stamped)).toEqual({ ok: true, brokenAt: null });
  });
});
