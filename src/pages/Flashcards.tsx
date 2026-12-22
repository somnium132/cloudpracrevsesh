import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, CheckCircle2, RotateCw } from 'lucide-react';
import { DOMAINS, DOMAIN_MAP } from '../data/domains';
import { getDueCards, previewIntervalLabel } from '../engine/sm2';
import { useStudy } from '../store/useStudyStore';
import type { DomainId, SM2Grade } from '../types/study';

type FilterMode = 'due' | 'missed' | 'bookmarked' | 'all' | DomainId;

export default function Flashcards() {
  const [params] = useSearchParams();
  const initialFilter = (params.get('filter') as FilterMode) || 'due';

  const { state, allCards, reviewCard, toggleBookmarkCard } = useStudy();
  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    if (filter === 'due') return getDueCards(allCards, state.flashcards);
    if (filter === 'missed') return allCards.filter((c) => c.source === 'missed');
    if (filter === 'bookmarked') return allCards.filter((c) => state.flashcards[c.id]?.bookmarked);
    if (filter === 'all') return allCards;
    return allCards.filter((c) => c.domainId === filter);
  }, [allCards, state.flashcards, filter]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [filter]);

  const card = deck[index];
  const progress = card ? state.flashcards[card.id] : undefined;

  const handleGrade = (grade: SM2Grade) => {
    if (!card) return;
    reviewCard(card.id, grade);
    setFlipped(false);
    if (filter === 'due') {
      // Deck shrinks dynamically; keep index safe
      setIndex((i) => Math.min(i, Math.max(0, deck.length - 2)));
    } else {
      setIndex((i) => (i + 1 < deck.length ? i + 1 : 0));
    }
  };

  // Keyboard shortcuts: Space to flip, 1-4 to grade when flipped
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!card || e.target instanceof HTMLInputElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleGrade('again');
        else if (e.key === '2') handleGrade('hard');
        else if (e.key === '3') handleGrade('good');
        else if (e.key === '4') handleGrade('easy');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const filters: Array<{ id: FilterMode; label: string }> = [
    { id: 'due', label: `Due (${getDueCards(allCards, state.flashcards).length})` },
    { id: 'missed', label: `Missed (${allCards.filter((c) => c.source === 'missed').length})` },
    { id: 'bookmarked', label: 'Bookmarked' },
    { id: 'all', label: `All (${allCards.length})` },
    ...DOMAINS.map((d) => ({ id: d.id as FilterMode, label: d.code })),
  ];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-primary">Smart flashcards</h1>
        <p className="text-sm text-secondary mt-1">
          SM-2 spaced repetition automatically prioritizes questions you missed.
        </p>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
            style={{
              borderColor: filter === f.id ? 'var(--accent)' : 'var(--border)',
              backgroundColor: filter === f.id ? 'var(--accent-soft)' : 'var(--surface)',
              color: filter === f.id ? 'var(--accent-bright)' : 'var(--text-secondary)',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!card ? (
        <div className="surface rounded-2xl p-10 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 mx-auto" style={{ color: 'var(--pass)' }} />
          <h2 className="text-lg font-bold text-primary">Queue clear</h2>
          <p className="text-sm text-secondary max-w-sm mx-auto">
            {filter === 'due'
              ? 'You reviewed every card scheduled for today. Switch to "All" to drill ahead.'
              : 'No flashcards match this filter yet.'}
          </p>
          {filter !== 'all' && (
            <button
              onClick={() => setFilter('all')}
              className="mt-2 px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Browse all cards
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-mono-num">
              Card {index + 1} / {deck.length}
            </span>
            <div className="flex items-center gap-3">
              {progress && progress.reps > 0 && (
                <span className="font-mono-num">Ease {progress.easeFactor} · Reps {progress.reps}</span>
              )}
              <button
                onClick={() => toggleBookmarkCard(card.id)}
                className="inline-flex items-center gap-1 hover:text-primary"
                style={{ color: progress?.bookmarked ? 'var(--accent-bright)' : undefined }}
              >
                <Bookmark className="w-3.5 h-3.5" fill={progress?.bookmarked ? 'currentColor' : 'none'} />
                {progress?.bookmarked ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          <div
            className="perspective-1000 cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setFlipped((f) => !f);
            }}
          >
            <div className={`grid transform-style-3d min-h-[290px] ${flipped ? 'rotate-y-180' : ''}`}>
              {/* Front */}
              <div className="col-start-1 row-start-1 backface-hidden surface rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[290px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: `${DOMAIN_MAP[card.domainId].color}20`,
                      color: DOMAIN_MAP[card.domainId].color,
                    }}
                  >
                    {DOMAIN_MAP[card.domainId].code}
                  </span>
                  <span className="text-xs text-muted">{card.subtopic}</span>
                  {card.source === 'missed' && (
                    <span
                      className="text-[11px] font-medium px-2 py-0.5 rounded ml-auto"
                      style={{ backgroundColor: 'var(--gap-soft)', color: 'var(--gap)' }}
                    >
                      Missed quiz
                    </span>
                  )}
                </div>

                <p className="text-lg sm:text-xl font-semibold text-primary leading-snug my-6 max-w-[55ch]">
                  {card.front}
                </p>

                <div className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <RotateCw className="w-3.5 h-3.5" />
                  Tap card or press Space to flip
                </div>
              </div>

              {/* Back */}
              <div
                className="col-start-1 row-start-1 backface-hidden rotate-y-180 surface-raised rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[290px] border"
                style={{ borderColor: 'var(--accent)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--accent-bright)' }}>
                    Answer
                  </span>
                  {card.service && (
                    <span className="text-xs font-mono-num text-muted">{card.service}</span>
                  )}
                </div>
                <p className="text-sm sm:text-base text-primary leading-relaxed whitespace-pre-line my-5">
                  {card.back}
                </p>
                <div className="text-xs text-muted">
                  Keys: <span className="font-mono-num">1</span> Again · <span className="font-mono-num">2</span> Hard ·{' '}
                  <span className="font-mono-num">3</span> Good · <span className="font-mono-num">4</span> Easy
                </div>
              </div>
            </div>
          </div>

          {flipped ? (
            <div className="grid grid-cols-4 gap-2.5">
              {(['again', 'hard', 'good', 'easy'] as SM2Grade[]).map((grade, gi) => {
                const interval = previewIntervalLabel(progress, card.id, grade);
                const color =
                  grade === 'again'
                    ? 'var(--gap)'
                    : grade === 'hard'
                      ? 'var(--accent)'
                      : grade === 'good'
                        ? 'var(--pass)'
                        : 'var(--info)';
                return (
                  <button
                    key={grade}
                    onClick={() => handleGrade(grade)}
                    className="surface rounded-xl py-3 px-2 text-center hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div className="text-sm font-semibold capitalize" style={{ color }}>
                      {grade}
                    </div>
                    <div className="text-[11px] text-muted font-mono-num mt-0.5">
                      {gi + 1} · {interval}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                onClick={() => setFlipped(true)}
                className="px-6 py-2.5 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                Reveal answer
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
