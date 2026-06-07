import { describe, expect, it } from 'vitest';
import {
  FALSE_START_MS,
  averageReaction,
  buildShareText,
  getDailyKey,
  getRank,
  summarizeRun
} from './game';

describe('reaction ranking', () => {
  it('assigns clear ranks from average milliseconds', () => {
    expect(getRank(180).label).toBe('S');
    expect(getRank(220).label).toBe('A');
    expect(getRank(270).label).toBe('B');
    expect(getRank(340).label).toBe('C');
    expect(getRank(420).label).toBe('느긋한 편');
  });
});

describe('run scoring', () => {
  it('averages five reaction rounds with integer rounding', () => {
    expect(averageReaction([201, 220, 239, 248, 260])).toBe(234);
  });

  it('penalizes false starts as a full second round', () => {
    const summary = summarizeRun([190, null, 210, 230, 240]);

    expect(summary.rounds).toEqual([190, FALSE_START_MS, 210, 230, 240]);
    expect(summary.averageMs).toBe(374);
    expect(summary.bestMs).toBe(190);
    expect(summary.falseStarts).toBe(1);
  });
});

describe('local challenge metadata', () => {
  it('uses a stable daily key for saved best scores', () => {
    expect(getDailyKey(new Date('2026-06-06T09:30:00+09:00'))).toBe(
      'zero-two-challenge:daily-best:2026-06-06'
    );
  });

  it('creates compact share text with the average and rank', () => {
    expect(
      buildShareText({
        averageMs: 214,
        bestMs: 187,
        falseStarts: 0,
        rank: getRank(214),
        rounds: [201, 208, 212, 221, 228]
      })
    ).toContain('0.2초 챌린지 214ms A급');
  });
});
