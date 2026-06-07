export const FALSE_START_MS = 1000;
export const TOTAL_ROUNDS = 5;

export type RankLabel = 'S' | 'A' | 'B' | 'C' | '느긋한 편';

export type ReactionRank = {
  label: RankLabel;
  title: string;
  note: string;
};

export type RoundInput = number | null;

export type RunSummary = {
  rounds: number[];
  averageMs: number;
  bestMs: number;
  falseStarts: number;
  rank: ReactionRank;
};

export const STORAGE_KEYS = {
  allTimeBest: 'zero-two-challenge:all-time-best',
  latestRun: 'zero-two-challenge:latest-run'
} as const;

export function getRank(averageMs: number): ReactionRank {
  if (averageMs < 200) {
    return {
      label: 'S',
      title: '초고속 반응',
      note: '초록불을 거의 예측한 수준이에요.'
    };
  }

  if (averageMs < 240) {
    return {
      label: 'A',
      title: '빠른 손',
      note: '대부분의 사람보다 충분히 빠른 편이에요.'
    };
  }

  if (averageMs < 300) {
    return {
      label: 'B',
      title: '안정권',
      note: '집중하면 0.2초대 진입을 노릴 수 있어요.'
    };
  }

  if (averageMs < 380) {
    return {
      label: 'C',
      title: '워밍업 필요',
      note: '두 번째 판부터 기록이 확 줄어들 가능성이 커요.'
    };
  }

  return {
    label: '느긋한 편',
    title: '여유로운 반응',
    note: '속도보다 타이밍을 보는 스타일이에요.'
  };
}

export function normalizeRounds(rounds: RoundInput[]): number[] {
  return rounds.map((round) => (round === null ? FALSE_START_MS : Math.max(0, Math.round(round))));
}

export function averageReaction(rounds: number[]): number {
  if (rounds.length === 0) {
    return 0;
  }

  const total = rounds.reduce((sum, round) => sum + round, 0);
  return Math.round(total / rounds.length);
}

export function summarizeRun(inputRounds: RoundInput[]): RunSummary {
  const rounds = normalizeRounds(inputRounds);
  const averageMs = averageReaction(rounds);
  const bestMs = Math.min(...rounds);

  return {
    rounds,
    averageMs,
    bestMs,
    falseStarts: inputRounds.filter((round) => round === null).length,
    rank: getRank(averageMs)
  };
}

export function getDailyKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `zero-two-challenge:daily-best:${year}-${month}-${day}`;
}

export function buildShareText(summary: RunSummary): string {
  return `0.2초 챌린지 ${summary.averageMs}ms ${summary.rank.label}급 - 내 반응속도 기록`;
}

export function formatMs(value: number): string {
  return `${Math.round(value)}ms`;
}

export function readNumber(storage: Storage, key: string): number | null {
  const raw = storage.getItem(key);
  if (!raw) {
    return null;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function writeBest(storage: Storage, key: string, score: number): number {
  const previous = readNumber(storage, key);
  const next = previous === null ? score : Math.min(previous, score);
  storage.setItem(key, String(next));
  return next;
}
