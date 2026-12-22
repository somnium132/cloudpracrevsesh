import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Layers,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { DOMAINS, DOMAIN_MAP, EXAM_SPECS } from '../data/domains';
import { percentToScaledScore } from '../engine/readiness';
import { buildExamQuestions } from '../engine/sessionBuilder';
import { useStudy } from '../store/useStudyStore';
import type { DomainId, ExamAttempt, Question } from '../types/study';
import QuestionCard from '../components/QuestionCard';

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function Exams() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const {
    state,
    questions,
    missedQuestionIds,
    recordAttempt,
    recordExamAttempt,
    addMissedQuestionsToCards,
  } = useStudy();

  const [session, setSession] = useState<{
    mode: 'full' | 'domain' | 'missed';
    title: string;
    domainFilter?: DomainId;
    items: Question[];
    answers: Record<string, string[]>;
    confidenceMap: Record<string, 'sure' | 'guess'>;
    flagged: string[];
    idx: number;
    timeLeftSec: number;
    startedAt: number;
  } | null>(null);

  const [result, setResult] = useState<ExamAttempt | null>(null);
  const [cardsToast, setCardsToast] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);

  // Sync focus mode query param when active exam starts/ends
  useEffect(() => {
    if (session) {
      navigate('/exams?active=1', { replace: true });
    }
  }, [session !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown timer
  useEffect(() => {
    if (!session) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (!prev) return null;
        if (prev.timeLeftSec <= 1) {
          return { ...prev, timeLeftSec: 0 };
        }
        return { ...prev, timeLeftSec: prev.timeLeftSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [Boolean(session)]);

  const startExam = (mode: 'full' | 'domain' | 'missed', domainId?: DomainId, examSet?: 1 | 2) => {
    const items = buildExamQuestions(questions, mode, {
      count: mode === 'full' ? 65 : undefined,
      domainId,
      missedIds: missedQuestionIds,
      examSet,
    });
    if (items.length === 0) return;

    const title =
      mode === 'full'
        ? examSet
          ? `CLF-C02 Mock Exam Set ${examSet} (${items.length}Q)`
          : `Weighted CLF-C02 Mix (${items.length}Q)`
        : mode === 'missed'
          ? `Missed Questions Drill (${items.length}Q)`
          : `${DOMAIN_MAP[domainId!].code} ${DOMAIN_MAP[domainId!].shortTitle} Quiz`;

    // Scale timer proportionally to real 90 min / 65 Qs (~83 sec/question)
    const durationSec = Math.round(items.length * (90 * 60) / 65);

    setResult(null);
    setShowReview(false);
    setCardsToast(null);
    setSession({
      mode,
      title,
      domainFilter: domainId,
      items,
      answers: {},
      confidenceMap: {},
      flagged: [],
      idx: 0,
      timeLeftSec: durationSec,
      startedAt: Date.now(),
    });
  };

  // Optional deep link from Dashboard domain cards: /exams?domain=d2
  const domainHint = params.get('domain') as DomainId | null;

  const finishExam = () => {
    if (!session) return;
    const breakdown: Record<DomainId, { correct: number; total: number }> = {
      d1: { correct: 0, total: 0 },
      d2: { correct: 0, total: 0 },
      d3: { correct: 0, total: 0 },
      d4: { correct: 0, total: 0 },
    };

    let correctCount = 0;
    for (const q of session.items) {
      const sel = session.answers[q.id] ?? [];
      const isCorrect =
        sel.length === q.correctIds.length && q.correctIds.every((id) => sel.includes(id));
      breakdown[q.domainId].total += 1;
      if (isCorrect) {
        correctCount += 1;
        breakdown[q.domainId].correct += 1;
      }
      recordAttempt(
        {
          questionId: q.id,
          domainId: q.domainId,
          subtopic: q.subtopic,
          selectedIds: sel,
          correct: isCorrect,
          confidence: session.confidenceMap[q.id],
          source: session.mode === 'full' ? 'exam' : 'quiz',
        },
        false,
      );
    }

    const totalQuestions = session.items.length;
    const percentScore = Math.round((correctCount / totalQuestions) * 100);
    const scaledScore = percentToScaledScore(percentScore);
    const durationSeconds = Math.max(10, Math.round((Date.now() - session.startedAt) / 1000));

    const saved = recordExamAttempt({
      mode: session.mode,
      domainFilter: session.domainFilter,
      title: session.title,
      questionIds: session.items.map((q) => q.id),
      answers: session.answers,
      confidenceMap: session.confidenceMap,
      flaggedIds: session.flagged,
      totalQuestions,
      correctCount,
      percentScore,
      scaledScore,
      passed: scaledScore >= EXAM_SPECS.passingScaledScore,
      durationSeconds,
      domainBreakdown: breakdown,
    });

    setSession(null);
    setResult(saved);
    navigate('/exams', { replace: true });
  };

  // Auto-submit when timer expires
  useEffect(() => {
    if (session && session.timeLeftSec === 0) {
      finishExam();
    }
  }, [session?.timeLeftSec]); // eslint-disable-line react-hooks/exhaustive-deps

  const resultMissedIds = useMemo(() => {
    if (!result) return [];
    return result.questionIds.filter((qId) => {
      const q = questions.find((item) => item.id === qId);
      if (!q) return false;
      const sel = result.answers[qId] ?? [];
      return !(sel.length === q.correctIds.length && q.correctIds.every((id) => sel.includes(id)));
    });
  }, [result, questions]);

  const resultLuckyGuessIds = useMemo(() => {
    if (!result?.confidenceMap) return [];
    return result.questionIds.filter((qId) => {
      if (result.confidenceMap?.[qId] !== 'guess') return false;
      const q = questions.find((item) => item.id === qId);
      if (!q) return false;
      const sel = result.answers[qId] ?? [];
      return sel.length === q.correctIds.length && q.correctIds.every((id) => sel.includes(id));
    });
  }, [result, questions]);

  // Active exam view (distraction-free)
  if (session) {
    const q = session.items[session.idx];
    const answeredCount = Object.values(session.answers).filter((a) => a.length > 0).length;
    const isLowTime = session.timeLeftSec < 120;

    return (
      <div className="space-y-5">
        {/* Sticky exam bar */}
        <div className="surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-primary">{session.title}</div>
            <div className="text-xs text-muted font-mono-num">
              {answeredCount}/{session.items.length} answered · {session.flagged.length} flagged
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold px-3 py-1.5 rounded-lg"
              style={{
                backgroundColor: isLowTime ? 'var(--gap-soft)' : 'var(--surface-raised)',
                color: isLowTime ? 'var(--gap)' : 'var(--text)',
              }}
            >
              <Clock className="w-4 h-4" />
              {formatTimer(session.timeLeftSec)}
            </div>
            <button
              onClick={finishExam}
              className="px-4 py-2 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Submit exam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-9 space-y-4">
            <QuestionCard
              question={q}
              index={session.idx}
              total={session.items.length}
              selectedIds={session.answers[q.id] ?? []}
              onChangeSelection={(ids) =>
                setSession((prev) =>
                  prev ? { ...prev, answers: { ...prev.answers, [q.id]: ids } } : null,
                )
              }
              revealed={false}
              examMode
              confidence={session.confidenceMap[q.id]}
              onChangeConfidence={(level) =>
                setSession((prev) =>
                  prev
                    ? { ...prev, confidenceMap: { ...prev.confidenceMap, [q.id]: level } }
                    : null,
                )
              }
              flagged={session.flagged.includes(q.id)}
              onToggleFlag={() =>
                setSession((prev) => {
                  if (!prev) return null;
                  const exists = prev.flagged.includes(q.id);
                  return {
                    ...prev,
                    flagged: exists
                      ? prev.flagged.filter((id) => id !== q.id)
                      : [...prev.flagged, q.id],
                  };
                })
              }
            />

            <div className="flex items-center justify-between">
              <button
                onClick={() =>
                  setSession((prev) => (prev ? { ...prev, idx: Math.max(0, prev.idx - 1) } : null))
                }
                disabled={session.idx === 0}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-line text-secondary hover:text-primary disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => {
                  if (session.idx + 1 < session.items.length) {
                    setSession((prev) => (prev ? { ...prev, idx: prev.idx + 1 } : null));
                  } else {
                    finishExam();
                  }
                }}
                className="px-5 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                {session.idx + 1 < session.items.length ? 'Next question' : 'Finish & grade'}
              </button>
            </div>
          </div>

          {/* Question navigator */}
          <aside className="surface rounded-2xl p-4 lg:col-span-3">
            <div className="text-xs font-semibold text-primary mb-3">Navigator</div>
            <div className="grid grid-cols-6 lg:grid-cols-5 gap-1.5">
              {session.items.map((item, i) => {
                const answered = (session.answers[item.id]?.length ?? 0) > 0;
                const isFlagged = session.flagged.includes(item.id);
                const isCurrent = i === session.idx;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSession((prev) => (prev ? { ...prev, idx: i } : null))}
                    className="relative h-8 rounded-md font-mono-num text-xs font-semibold border transition-colors"
                    style={{
                      borderColor: isCurrent
                        ? 'var(--accent)'
                        : isFlagged
                          ? 'var(--gap)'
                          : 'var(--border)',
                      backgroundColor: isCurrent
                        ? 'var(--accent-soft)'
                        : answered
                          ? 'var(--pass-soft)'
                          : 'var(--surface-raised)',
                      color: isCurrent
                        ? 'var(--accent-bright)'
                        : answered
                          ? 'var(--pass)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {i + 1}
                    {isFlagged && (
                      <Flag
                        className="w-2.5 h-2.5 absolute -top-1 -right-1"
                        style={{ color: 'var(--gap)' }}
                        fill="currentColor"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-3 border-t border-line space-y-1.5 text-[11px] text-muted">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--pass-soft)' }} />
                Answered
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--surface-raised)', border: '1px solid var(--border)' }} />
                Unanswered
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Results screen
  if (result) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <section className="surface rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-3"
              style={{
                backgroundColor: result.passed ? 'var(--pass-soft)' : 'var(--gap-soft)',
                color: result.passed ? 'var(--pass)' : 'var(--gap)',
              }}
            >
              {result.passed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passing score (≥ 700)
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  Below passing threshold (700)
                </>
              )}
            </div>
            <h1 className="text-2xl font-bold text-primary">{result.title}</h1>
            <p className="text-sm text-secondary mt-1">
              {result.correctCount} of {result.totalQuestions} correct ({result.percentScore}%) in{' '}
              {formatTimer(result.durationSeconds)}.
            </p>
          </div>

          <div className="text-left sm:text-right">
            <div className="font-mono-num text-5xl font-bold text-primary">{result.scaledScore}</div>
            <div className="text-xs text-muted mt-1">estimated of 1000</div>
          </div>
        </section>

        {/* Per-domain breakdown */}
        <section className="surface rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-primary mb-4">Domain breakdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DOMAINS.map((d) => {
              const bucket = result.domainBreakdown[d.id];
              const pct = bucket.total > 0 ? Math.round((bucket.correct / bucket.total) * 100) : null;
              return (
                <div key={d.id} className="surface-raised rounded-xl p-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="font-semibold text-primary">
                      {d.code} · {d.shortTitle}
                    </span>
                    <span className="font-mono-num font-bold text-primary">
                      {pct !== null ? `${pct}%` : '—'}
                    </span>
                  </div>
                  <div className="text-xs text-muted font-mono-num">
                    {bucket.correct} / {bucket.total} correct
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {(resultMissedIds.length > 0 || resultLuckyGuessIds.length > 0) && (
              <button
                onClick={() => {
                  const targets = Array.from(new Set([...resultMissedIds, ...resultLuckyGuessIds]));
                  const added = addMissedQuestionsToCards(targets);
                  setCardsToast(
                    added > 0
                      ? `Added ${added} item${added === 1 ? '' : 's'} (missed + lucky guesses) to your flashcard queue.`
                      : 'All missed and lucky-guess questions are already queued in Flashcards.',
                  );
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <Layers className="w-4 h-4" />
                Send {resultMissedIds.length} missed
                {resultLuckyGuessIds.length > 0 ? ` + ${resultLuckyGuessIds.length} guesses` : ''} to flashcards
              </button>
            )}
            <button
              onClick={() => setShowReview((v) => !v)}
              className="px-4 py-2.5 rounded-lg text-sm font-medium border border-line text-secondary hover:text-primary"
            >
              {showReview ? 'Hide answer review' : 'Review all answers'}
            </button>
            <button
              onClick={() => setResult(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium text-secondary hover:text-primary ml-auto"
            >
              <RotateCcw className="w-4 h-4" />
              Back to exams
            </button>
          </div>
          {cardsToast && (
            <p className="text-xs mt-3" style={{ color: 'var(--pass)' }}>
              {cardsToast}
            </p>
          )}
        </section>

        {showReview && (
          <div className="space-y-4">
            {result.questionIds.map((qId, i) => {
              const q = questions.find((item) => item.id === qId);
              if (!q) return null;
              return (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={i}
                  total={result.questionIds.length}
                  selectedIds={result.answers[q.id] ?? []}
                  onChangeSelection={() => {}}
                  confidence={result.confidenceMap?.[q.id]}
                  revealed
                  examMode
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Exam launcher view
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Practice exams</h1>
        <p className="text-sm text-secondary mt-1">
          Timed CLF-C02 simulations scored on the 100–1000 scale. Current seed bank holds{' '}
          <span className="font-mono-num font-semibold text-primary">{questions.length}</span>{' '}
          original questions across all 4 domains.
        </p>
      </div>

      {/* Full 65-Question Mock Exams */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="surface rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-secondary">
              <ClipboardCheck className="w-4 h-4" />
              Mock Exam Set 1 · 65Q · 90 min
            </div>
            <h2 className="text-lg font-bold text-primary">Core CLF-C02 Practice Exam</h2>
            <p className="text-xs sm:text-sm text-secondary leading-relaxed">
              Foundational weighted simulation across all 4 exam domains with timer, flag-for-review, and scaled score report.
            </p>
          </div>
          <button
            onClick={() => startExam('full', undefined, 1)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-line text-primary hover:border-[var(--accent)] self-start"
          >
            <Play className="w-4 h-4" />
            Start Set 1 (65Q)
          </button>
        </section>

        <section
          className="surface rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden"
          style={{
            backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.08), transparent 52%)',
          }}
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--accent-bright)' }}>
              <ClipboardCheck className="w-4 h-4" />
              Mock Exam Set 2 · 65Q · 90 min · New
            </div>
            <h2 className="text-lg font-bold text-primary">Fresh Scenarios & Services Exam</h2>
            <p className="text-xs sm:text-sm text-secondary leading-relaxed">
              65 brand-new questions covering Lightsail, EKS, DMS, Storage Gateway, Transit Gateway, Step Functions, Textract, CUR, and more.
            </p>
          </div>
          <button
            onClick={() => startExam('full', undefined, 2)}
            className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold self-start"
          >
            <Play className="w-4 h-4" />
            Start Set 2 (65Q)
          </button>
        </section>
      </div>

      {/* Random 65Q weighted mix across all 130 questions */}
      <section className="surface-raised rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-primary">Randomized Weighted Mix (65 of {questions.length}Q)</h3>
          <p className="text-xs text-muted mt-0.5">
            Draws a fresh 65-question weighted mix across both sets (34% Tech, 30% Security, 24% Concepts, 12% Billing).
          </p>
        </div>
        <button
          onClick={() => startExam('full')}
          className="px-4 py-2 rounded-lg text-xs font-semibold border border-line text-primary hover:border-[var(--accent)]"
        >
          Start random 65Q mix
        </button>
      </section>

      {/* Domain drills */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DOMAINS.map((d) => {
          const count = questions.filter((q) => q.domainId === d.id).length;
          const highlighted = domainHint === d.id;
          return (
            <div
              key={d.id}
              className="surface rounded-2xl p-5 flex items-start justify-between gap-4"
              style={{ borderColor: highlighted ? 'var(--accent)' : undefined }}
            >
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: `${d.color}20`, color: d.color }}
                  >
                    {d.code}
                  </span>
                  <span className="text-sm font-bold text-primary">{d.title}</span>
                </div>
                <p className="text-xs text-muted">{d.description}</p>
                <div className="text-xs text-secondary font-mono-num mt-2">
                  {count} questions · {Math.round(d.weight * 100)}% exam weight
                </div>
              </div>
              <button
                onClick={() => startExam('domain', d.id)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-line text-primary hover:border-[var(--accent)] shrink-0"
              >
                Drill {d.code}
              </button>
            </div>
          );
        })}
      </div>

      {/* Missed questions drill */}
      <div className="surface-raised rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-primary">Missed questions drill</h3>
          <p className="text-xs text-muted mt-0.5">
            {missedQuestionIds.length > 0
              ? `Retest all ${missedQuestionIds.length} questions you most recently got wrong.`
              : 'You have no unresolved missed questions right now.'}
          </p>
        </div>
        <button
          onClick={() => startExam('missed')}
          disabled={missedQuestionIds.length === 0}
          className="px-4 py-2 rounded-lg text-xs font-semibold border border-line text-primary disabled:opacity-40"
        >
          Retry missed ({missedQuestionIds.length})
        </button>
      </div>

      {/* History */}
      {state.examHistory.length > 0 && (
        <section className="surface rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-primary mb-3">Recent attempts</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="text-muted border-b border-line">
                <tr>
                  <th className="py-2 pr-4 font-medium">Exam</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 pr-4 font-medium">Scaled</th>
                  <th className="py-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {state.examHistory.slice(0, 6).map((h) => (
                  <tr key={h.id} className="border-b border-line last:border-0">
                    <td className="py-2.5 pr-4 text-primary font-medium">{h.title}</td>
                    <td className="py-2.5 pr-4 text-muted font-mono-num">
                      {h.completedAt.slice(0, 10)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-num text-secondary">
                      {h.correctCount}/{h.totalQuestions} ({h.percentScore}%)
                    </td>
                    <td
                      className="py-2.5 pr-4 font-mono-num font-bold"
                      style={{ color: h.passed ? 'var(--pass)' : 'var(--gap)' }}
                    >
                      {h.scaledScore}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => {
                          setResult(h);
                          setShowReview(false);
                        }}
                        className="text-xs underline text-secondary hover:text-primary"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
