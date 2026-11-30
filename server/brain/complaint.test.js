import { describe, expect, it } from 'vitest';
import { generateComplaint } from './complaint.js';
import { detectVoiceCommand } from '../../web/src/voice/conversation.js';
import {
  buildHisaabSpokenSummary,
  computeShiftStats,
} from '../../web/src/data/sample.js';

describe('Voice commands, Hisaab earnings formula & Complaint generator', () => {
  it('recognizes aaj ka hisaab, hisaab batao, and complaint banao commands', () => {
    expect(detectVoiceCommand('aaj ka hisaab')).toBe('hisaab');
    expect(detectVoiceCommand('Hisaab batao')).toBe('hisaab');
    expect(detectVoiceCommand('आज का हिसाब')).toBe('hisaab');
    expect(detectVoiceCommand('complaint banao')).toBe('complaint');
    expect(detectVoiceCommand('शिकायत बनाओ')).toBe('complaint');
    expect(detectVoiceCommand('Meghana Foods mein 20 minute ruka hoon')).toBeNull();
  });

  it('computes waiting money lost at Rs 102/hr and builds spoken summary', () => {
    const entries = [
      { type: 'waiting', stopMinutes: 27, amount: 0 },
      { type: 'waiting', stopMinutes: 22, amount: 60 },
      { type: 'penalty', stopMinutes: 0, amount: 120 },
    ];
    const stats = computeShiftStats(entries);
    expect(stats.waitingMinutes).toBe(49);
    expect(stats.waitLossInr).toBe(83);
    expect(stats.penaltyCount).toBe(1);

    const spoken = buildHisaabSpokenSummary(stats);
    expect(spoken).toBe(
      'Aaj aapne 49 minute free mein wait kiya, lagbhag 83 rupaye ka nuksaan. Ek penalty dispute kar sakte ho.'
    );
  });

  it('generates template complaint with evidence table and Chain verified at line when no key is set', async () => {
    const sampleEntries = [
      {
        time: '14:15',
        place: 'Meghana Foods, Koramangala',
        type: 'waiting',
        stopMinutes: 22,
        orderId: '4417',
        amount: 60,
        hash: 'a3f91234567890abcdef',
      },
    ];

    const { text } = await generateComplaint(
      { entries: sampleEntries, platform: 'Karnataka gig worker portal' },
      { apiKey: '' }
    );

    expect(text).toContain('Karnataka gig worker portal');
    expect(text).toContain('Time  | Place | Type | Duration | Order | Seal Code');
    expect(text).toContain('14:15 | Meghana Foods, Koramangala | Waiting | 22m | #4417 | #A3F9');
    expect(text).toMatch(/Chain verified at \d{1,2}:\d{2} (AM|PM)/);
  });
});
