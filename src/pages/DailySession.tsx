import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, CheckCircle2, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { buildDailySession } from '../engine/sessionBuilder';
import { previewIntervalLabel } from '../engine/sm2';
import { useStudy } from '../store/useStudyStore';
import type { SM2Grade } from '../types/study';
import QuestionCard from '../components/QuestionCard';

type Stage = 'cards' | 'lesson' | 'quiz' | 'done';

export default function DailySession() {
  const {
    state,
    readiness,
    questions,
    lessons,
    allCards,
    reviewCard,
    recordAttempt,
    toggleLessonMastered,
    recordDailySession,
  } = useStudy();

  // Freeze session plan once opened so answering questions doesn't reshuffle mid-session
  const [plan] = useState(() =>
    buildDailySession(state, readiness, questions, lessons, allCards),
  );

  const initialStage: Stage =
    plan.dueCards.length > 0 ? 'cards' : plan.lesson ? 'lesson' : 'quiz';

  const [stage, setStage] = useState<Stage>(initialStage);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardsDone, setCardsDone] = useState(0);

  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [startedAt] = useState(() => Date.now());

  const currentCard = plan.dueCards[cardIdx];
  const currentQ = plan.questions[qIdx];

  const steps: Array<{ id: Stage; label: string; enabled: boolean }> = [
    { id: 'cards', label: 'Flashcards', enabled: plan.dueCards.length > 0 },
    { id: 'lesson', label: 'Micro-lesson', enabled: Boolean(plan.lesson) },
    { id: 'quiz', label: 'Adaptive drill', enabled: true },
  ];

  const handleGradeCard = (grade: SM2Grade) => {
    if (!currentCard) return;
    reviewCard(currentCard.id, grade);
    setCardsDone((c) => c + 1);
    setFlipped(false);
    if (cardIdx + 1 < plan.dueCards.length) {
      setCardIdx((i) => i + 1);
    } else {
      setStage(plan.lesson ? 'lesson' : 'quiz');
    }
  };

  const handleLessonDone = () => {
    if (plan.lesson && !state.masteredLessonIds.includes(plan.lesson.id)) {
      toggleLessonMastered(plan.lesson.id);
    }
    setStage('quiz');
  };

  const handleCheckAnswer = () => {
    if (!currentQ) return;
    const isCorrect =
      selected.length === currentQ.correctIds.length &&
      currentQ.correctIds.every((id) => selected.includes(id));
    recordAttempt({
      questionId: currentQ.id,
      domainId: currentQ.domainId,
      subtopic: currentQ.subtopic,
      selectedIds: selected,
      correct: isCorrect,
      source: 'session',
    });
    if (isCorrect) setCorrectCount((c) => c + 1);
    setAnsweredCount((n) => n + 1);
    setRevealed(true);
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 < plan.questions.length) {
      setQIdx((i) => i + 1);
      setSelected([]);
      setRevealed(false);
      return;
    }
    const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    recordDailySession({
      minutesCompleted: mins,
      questionsAnswered: answeredCount,
      correctCount,
      cardsReviewed: cardsDone,
      focusDomainId: plan.focusDomain.id,
    });
    setStage('done');
  };

  const progressPct = useMemo(() => {
    const totalItems = plan.dueCards.length + (plan.lesson ? 1 : 0) + plan.questions.length;
    if (totalItems === 0) return 100;
    let done = 0;
    if (stage === 'cards') done = cardIdx;
    else if (stage === 'lesson') done = plan.dueCards.length;
    else if (stage === 'quiz') done = plan.dueCards.length + (plan.lesson ? 1 : 0) + qIdx;
    else done = totalItems;
    return Math.round((done / totalItems) * 100);
  }, [stage, cardIdx, qIdx, plan]);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header + stepper */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-primary">Daily adaptive session</h1>
            <p className="text-sm text-secondary mt-0.5">
              Targeting {plan.focusDomain.code} {plan.focusDomain.title} ({Math.round(plan.focusDomain.weight * 100)}% of exam)
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-primary px-2.5 py-1 rounded-md surface-raised">
            {progressPct}% complete
          </span>
        </div>

        <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ring-track)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        {stage !== 'done' && (
          <div className="flex flex-wrap gap-2">
            {steps
              .filter((s) => s.enabled)
              .map((s) => {
                const active = stage === s.id;
                return (
                  <span
                    key={s.id}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface)',
                      color: active ? 'var(--accent-bright)' : 'var(--text-muted)',
                    }}
                  >
                    {s.label}
                  </span>
                );
              })}
          </div>
        )}
      </div>

      {/* Stage 1: Flashcards */}
      {stage === 'cards' && currentCard && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Warm-up card {cardIdx + 1} of {plan.dueCards.length}
            </span>
            <button
              onClick={() => setStage(plan.lesson ? 'lesson' : 'quiz')}
              className="underline hover:text-primary"
            >
              Skip warm-up
            </button>
          </div>

          <div
            className="perspective-1000 cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
          >
            <div className={`grid transform-style-3d min-h-[260px] ${flipped ? 'rotate-y-180' : ''}`}>
              <div className="col-start-1 row-start-1 backface-hidden surface rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{currentCard.subtopic}</span>
                  <span>{currentCard.source === 'missed' ? 'From missed quiz' : 'Core concept'}</span>
                </div>
                <p className="text-lg sm:text-xl font-semibold text-primary leading-snug my-6">
                  {currentCard.front}
                </p>
                <div className="text-xs text-muted">Tap or press Space to reveal answer</div>
              </div>

              <div
                className="col-start-1 row-start-1 backface-hidden rotate-y-180 surface-raised rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[260px] border"
                style={{ borderColor: 'var(--accent)' }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--accent-bright)' }}>
                  Answer
                </div>
                <p className="text-sm sm:text-base text-primary leading-relaxed whitespace-pre-line my-4">
                  {currentCard.back}
                </p>
                <div className="text-xs text-muted">Grade how well you recalled this</div>
              </div>
            </div>
          </div>

          {flipped && (
            <div className="grid grid-cols-4 gap-2.5">
              {(['again', 'hard', 'good', 'easy'] as SM2Grade[]).map((grade) => {
                const label = grade[0].toUpperCase() + grade.slice(1);
                const interval = previewIntervalLabel(
                  state.flashcards[currentCard.id],
                  currentCard.id,
                  grade,
                );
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
                    onClick={() => handleGradeCard(grade)}
                    className="surface rounded-xl py-3 px-2 text-center hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div className="text-sm font-semibold" style={{ color }}>
                      {label}
                    </div>
                    <div className="text-[11px] text-muted font-mono-num mt-0.5">{interval}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Stage 2: Targeted Micro-Lesson */}
      {stage === 'lesson' && plan.lesson && (
        <article className="surface rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--accent-bright)' }}>
              <BookOpen className="w-4 h-4" />
              Micro-lesson · {plan.lesson.readMinutes} min read
            </div>
            <button
              onClick={() => setStage('quiz')}
              className="text-xs text-muted underline hover:text-primary"
            >
              Skip to drill
            </button>
          </div>

          <div>
            <h2 className="text-xl font-bold text-primary">{plan.lesson.title}</h2>
            <p className="text-sm text-secondary mt-2 leading-relaxed">{plan.lesson.summary}</p>
          </div>

          <ul className="space-y-2.5">
            {plan.lesson.keyPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-primary leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pass)' }} />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {plan.lesson.comparison && (
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead style={{ backgroundColor: 'var(--surface-raised)' }}>
                  <tr>
                    {plan.lesson.comparison.headers.map((h) => (
                      <th key={h} className="px-3.5 py-2.5 font-semibold text-primary">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.lesson.comparison.rows.map((row) => (
                    <tr key={row.feature} className="border-t border-line">
                      <td className="px-3.5 py-2.5 font-semibold text-primary">{row.feature}</td>
                      {row.values.map((val, vi) => (
                        <td key={vi} className="px-3.5 py-2.5 text-secondary">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div
            className="rounded-xl p-4 border"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              borderColor: 'rgba(245, 158, 11, 0.35)',
            }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold mb-2 text-primary">
              <AlertTriangle className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Exam traps to avoid
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-primary leading-relaxed">
              {plan.lesson.examTraps.map((trap, i) => (
                <li key={i}>• {trap}</li>
              ))}
            </ul>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleLessonDone}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Mark understood & start drill
            </button>
          </div>
        </article>
      )}

      {/* Stage 3: Adaptive Quiz Drill */}
      {stage === 'quiz' && currentQ && (
        <QuestionCard
          question={currentQ}
          index={qIdx}
          total={plan.questions.length}
          selectedIds={selected}
          onChangeSelection={setSelected}
          revealed={revealed}
          onSubmit={handleCheckAnswer}
          onNext={handleNextQuestion}
          nextLabel={qIdx + 1 >= plan.questions.length ? 'Finish session' : 'Next question'}
        />
      )}

      {/* Stage 4: Done Summary */}
      {stage === 'done' && (
        <div className="surface rounded-2xl p-8 text-center space-y-5">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: 'var(--pass-soft)' }}
          >
            <Sparkles className="w-7 h-7" style={{ color: 'var(--pass)' }} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-primary">Session complete</h2>
            <p className="text-sm text-secondary mt-1">
              Your readiness score and spaced-repetition queue just updated.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">{cardsDone}</div>
              <div className="text-xs text-muted mt-0.5">Cards graded</div>
            </div>
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">
                {answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0}%
              </div>
              <div className="text-xs text-muted mt-0.5">Drill accuracy</div>
            </div>
            <div className="surface-raised rounded-xl p-4">
              <div className="font-mono-num text-2xl font-bold text-primary">
                {readiness.scaledScore}
              </div>
              <div className="text-xs text-muted mt-0.5">Readiness</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Back to overview
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-line text-secondary hover:text-primary"
            >
              <RotateCcw className="w-4 h-4" />
              Run another round
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
