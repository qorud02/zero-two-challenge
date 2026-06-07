import { RotateCcw, Share2, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  RoundInput,
  RunSummary,
  STORAGE_KEYS,
  TOTAL_ROUNDS,
  buildShareText,
  formatMs,
  getDailyKey,
  readNumber,
  summarizeRun,
  writeBest
} from './game';

type Phase = 'idle' | 'waiting' | 'ready' | 'summary';

const WAIT_MIN_MS = 800;
const WAIT_MAX_MS = 2100;

function randomWait(): number {
  return WAIT_MIN_MS + Math.round(Math.random() * (WAIT_MAX_MS - WAIT_MIN_MS));
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [rounds, setRounds] = useState<RoundInput[]>([]);
  const [readyAt, setReadyAt] = useState<number | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [allTimeBest, setAllTimeBest] = useState<number | null>(null);
  const [dailyBest, setDailyBest] = useState<number | null>(null);
  const [shareNotice, setShareNotice] = useState('');
  const timerRef = useRef<number | null>(null);

  const currentRound = Math.min(rounds.length + 1, TOTAL_ROUNDS);
  const lastRound = rounds[rounds.length - 1];
  const progress = Math.round((rounds.length / TOTAL_ROUNDS) * 100);

  const padLabel = useMemo(() => {
    if (phase === 'ready') {
      return '지금 탭';
    }
    if (phase === 'waiting') {
      return '초록색이 되면 탭';
    }
    return '시작';
  }, [phase]);

  useEffect(() => {
    setAllTimeBest(readNumber(window.localStorage, STORAGE_KEYS.allTimeBest));
    setDailyBest(readNumber(window.localStorage, getDailyKey()));
  }, []);

  useEffect(() => {
    if (phase !== 'waiting') {
      return;
    }

    timerRef.current = window.setTimeout(() => {
      setReadyAt(performance.now());
      setPhase('ready');
    }, randomWait());

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [phase, rounds.length]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // PWA registration is helpful, but the game should still run without it.
      });
    }
  }, []);

  function startRun() {
    setRounds([]);
    setSummary(null);
    setReadyAt(null);
    setShareNotice('');
    setPhase('waiting');
  }

  function finishRound(round: RoundInput) {
    const nextRounds = [...rounds, round];
    setRounds(nextRounds);
    setReadyAt(null);

    if (nextRounds.length >= TOTAL_ROUNDS) {
      const nextSummary = summarizeRun(nextRounds);
      setSummary(nextSummary);
      window.localStorage.setItem(STORAGE_KEYS.latestRun, JSON.stringify(nextSummary));
      setAllTimeBest(writeBest(window.localStorage, STORAGE_KEYS.allTimeBest, nextSummary.averageMs));
      setDailyBest(writeBest(window.localStorage, getDailyKey(), nextSummary.averageMs));
      setPhase('summary');
      return;
    }

    setPhase('waiting');
  }

  function handlePadTap() {
    if (phase === 'idle' || phase === 'summary') {
      startRun();
      return;
    }

    if (phase === 'waiting') {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      finishRound(null);
      return;
    }

    if (phase === 'ready' && readyAt !== null) {
      finishRound(performance.now() - readyAt);
    }
  }

  async function shareResult() {
    if (!summary) {
      return;
    }

    const text = buildShareText(summary);
    try {
      if (navigator.share) {
        await navigator.share({ text, title: '0.2초 챌린지' });
        setShareNotice('공유 준비 완료');
      } else {
        await navigator.clipboard.writeText(text);
        setShareNotice('공유 문구를 복사했어요');
      }
    } catch {
      setShareNotice('공유가 취소됐어요');
    }
  }

  return (
    <main className="app-shell">
      <section className="score-strip" aria-label="기록 요약">
        <div>
          <span>오늘 최고</span>
          <strong>{dailyBest === null ? '--' : formatMs(dailyBest)}</strong>
        </div>
        <div>
          <span>전체 최고</span>
          <strong>{allTimeBest === null ? '--' : formatMs(allTimeBest)}</strong>
        </div>
        <div>
          <span>라운드</span>
          <strong>{phase === 'summary' ? '완료' : `${currentRound} / ${TOTAL_ROUNDS}`}</strong>
        </div>
      </section>

      <section className="challenge-zone" aria-label="반응속도 챌린지">
        <div className="title-lockup">
          <div className="brand-mark" aria-hidden="true">
            <Zap size={30} strokeWidth={2.4} />
          </div>
          <div>
            <p>Reaction Rank Test</p>
            <h1>0.2초 챌린지</h1>
          </div>
        </div>

        <button
          className={`reaction-pad ${phase}`}
          onClick={handlePadTap}
          type="button"
          aria-label={padLabel}
        >
          <span className="pad-orbit" aria-hidden="true" />
          <span className="pad-main">
            {phase === 'ready' ? 'TAP' : phase === 'waiting' ? 'WAIT' : 'START'}
          </span>
          <span className="pad-sub">
            {phase === 'ready'
              ? '지금 탭'
              : phase === 'waiting'
                ? '초록색이 되면 탭'
                : '시작'}
          </span>
        </button>

        <div className="progress-track" aria-label="진행률">
          <span style={{ width: `${phase === 'summary' ? 100 : progress}%` }} />
        </div>

        <p className="round-feedback" aria-live="polite">
          {phase === 'idle' && '5번의 탭으로 평균 반응속도를 측정합니다.'}
          {phase === 'waiting' && `${currentRound} / ${TOTAL_ROUNDS} - 너무 빨리 누르면 1000ms 벌점`}
          {phase === 'ready' && `${currentRound} / ${TOTAL_ROUNDS} - 지금 탭하세요`}
          {phase === 'summary' && '최종 기록'}
          {lastRound !== undefined && phase !== 'summary'
            ? lastRound === null
              ? ' · 방금 라운드: 성급한 탭'
              : ` · 방금 라운드: ${formatMs(lastRound)}`
            : ''}
        </p>
      </section>

      {summary ? (
        <section className="result-panel" aria-label="최종 결과">
          <div>
            <span className="result-kicker">최종 기록</span>
            <h2>평균 {formatMs(summary.averageMs)}</h2>
            <p>
              최고 {formatMs(summary.bestMs)} · 성급한 탭 {summary.falseStarts}회
            </p>
          </div>
          <div className="rank-badge">
            <strong>{summary.rank.label}</strong>
            <span>{summary.rank.title}</span>
          </div>
          <p className="rank-note">{summary.rank.note}</p>
          <div className="result-actions">
            <button onClick={startRun} type="button">
              <RotateCcw size={18} />
              다시하기
            </button>
            <button onClick={shareResult} type="button">
              <Share2 size={18} />
              공유
            </button>
          </div>
          {shareNotice ? <p className="share-notice">{shareNotice}</p> : null}
        </section>
      ) : (
        <section className="install-panel" aria-label="설치 안내">
          <strong>설치 가능</strong>
          <span>휴대폰 브라우저에서 홈 화면에 추가하면 앱처럼 실행됩니다.</span>
        </section>
      )}
    </main>
  );
}
