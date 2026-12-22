import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, ChevronLeft } from 'lucide-react';
import { DOMAINS, DOMAIN_MAP } from '../data/domains';
import { useStudy } from '../store/useStudyStore';
import type { DomainId, Lesson } from '../types/study';
import QuestionCard from '../components/QuestionCard';

export default function Learn() {
  const { state, lessons, questions, toggleLessonMastered, recordAttempt } = useStudy();
  const [domainFilter, setDomainFilter] = useState<'all' | DomainId>('all');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [checkIdx, setCheckIdx] = useState<number | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);

  const visibleLessons = useMemo(
    () => (domainFilter === 'all' ? lessons : lessons.filter((l) => l.domainId === domainFilter)),
    [lessons, domainFilter],
  );

  const checkQuestions = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.quickCheckIds
      .map((id) => questions.find((q) => q.id === id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [activeLesson, questions]);

  const openLesson = (lesson: Lesson) => {
    setActiveLesson(lesson);
    setCheckIdx(null);
    setSelected([]);
    setRevealed(false);
  };

  if (activeLesson) {
    const mastered = state.masteredLessonIds.includes(activeLesson.id);
    const domain = DOMAIN_MAP[activeLesson.domainId];
    const currentCheck = checkIdx !== null ? checkQuestions[checkIdx] : null;

    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <button
          onClick={() => setActiveLesson(null)}
          className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-primary"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to library
        </button>

        <article className="surface rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-md"
                style={{ backgroundColor: `${domain.color}20`, color: domain.color }}
              >
                {domain.code} · {domain.shortTitle}
              </span>
              <span className="text-xs text-muted">{activeLesson.readMinutes} min read</span>
            </div>

            <button
              onClick={() => toggleLessonMastered(activeLesson.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
              style={{
                borderColor: mastered ? 'var(--pass)' : 'var(--border)',
                backgroundColor: mastered ? 'var(--pass-soft)' : 'transparent',
                color: mastered ? 'var(--pass)' : 'var(--text-secondary)',
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {mastered ? 'Mastered' : 'Mark as mastered'}
            </button>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-primary leading-tight">{activeLesson.title}</h1>
            <p className="text-sm sm:text-[15px] text-secondary mt-2 leading-relaxed max-w-[68ch]">
              {activeLesson.summary}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-primary">Core takeaways</h2>
            <ul className="space-y-2.5">
              {activeLesson.keyPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-primary leading-relaxed max-w-[68ch]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pass)' }} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {activeLesson.comparison && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-primary">{activeLesson.comparison.title}</h2>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead style={{ backgroundColor: 'var(--surface-raised)' }}>
                    <tr>
                      {activeLesson.comparison.headers.map((h) => (
                        <th key={h} className="px-3.5 py-2.5 font-semibold text-primary whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeLesson.comparison.rows.map((row) => (
                      <tr key={row.feature} className="border-t border-line">
                        <td className="px-3.5 py-2.5 font-semibold text-primary whitespace-nowrap">
                          {row.feature}
                        </td>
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
              Exam traps to watch for
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-primary leading-relaxed">
              {activeLesson.examTraps.map((trap, i) => (
                <li key={i}>• {trap}</li>
              ))}
            </ul>
          </div>

          {checkQuestions.length > 0 && checkIdx === null && (
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  setCheckIdx(0);
                  setSelected([]);
                  setRevealed(false);
                }}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                Take {checkQuestions.length}-question check
              </button>
            </div>
          )}
        </article>

        {currentCheck && checkIdx !== null && (
          <QuestionCard
            question={currentCheck}
            index={checkIdx}
            total={checkQuestions.length}
            selectedIds={selected}
            onChangeSelection={setSelected}
            revealed={revealed}
            onSubmit={() => {
              const correct =
                selected.length === currentCheck.correctIds.length &&
                currentCheck.correctIds.every((id) => selected.includes(id));
              recordAttempt({
                questionId: currentCheck.id,
                domainId: currentCheck.domainId,
                subtopic: currentCheck.subtopic,
                selectedIds: selected,
                correct,
                source: 'lesson',
              });
              setRevealed(true);
            }}
            onNext={() => {
              if (checkIdx + 1 < checkQuestions.length) {
                setCheckIdx(checkIdx + 1);
                setSelected([]);
                setRevealed(false);
              } else {
                if (!mastered) toggleLessonMastered(activeLesson.id);
                setCheckIdx(null);
              }
            }}
            nextLabel={checkIdx + 1 < checkQuestions.length ? 'Next check question' : 'Finish check'}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Study library</h1>
          <p className="text-sm text-secondary mt-1">
            Concise CLF-C02 micro-guides with comparison tables and inline checks.
          </p>
        </div>
        <div className="text-xs font-mono-num text-secondary surface-raised px-3 py-1.5 rounded-lg">
          {state.masteredLessonIds.length} / {lessons.length} mastered
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setDomainFilter('all')}
          className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
          style={{
            borderColor: domainFilter === 'all' ? 'var(--accent)' : 'var(--border)',
            backgroundColor: domainFilter === 'all' ? 'var(--accent-soft)' : 'var(--surface)',
            color: domainFilter === 'all' ? 'var(--accent-bright)' : 'var(--text-secondary)',
          }}
        >
          All domains
        </button>
        {DOMAINS.map((d) => (
          <button
            key={d.id}
            onClick={() => setDomainFilter(d.id)}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
            style={{
              borderColor: domainFilter === d.id ? 'var(--accent)' : 'var(--border)',
              backgroundColor: domainFilter === d.id ? 'var(--accent-soft)' : 'var(--surface)',
              color: domainFilter === d.id ? 'var(--accent-bright)' : 'var(--text-secondary)',
            }}
          >
            {d.code} · {d.shortTitle}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleLessons.map((lesson) => {
          const domain = DOMAIN_MAP[lesson.domainId];
          const done = state.masteredLessonIds.includes(lesson.id);
          return (
            <button
              key={lesson.id}
              onClick={() => openLesson(lesson)}
              className="surface rounded-2xl p-5 text-left hover:border-line-strong transition-all flex flex-col justify-between gap-4 relative overflow-hidden"
            >
              <div
                className="absolute inset-x-0 top-0 h-[2px] opacity-75"
                style={{ backgroundColor: domain.color }}
              />
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded"
                    style={{ backgroundColor: `${domain.color}20`, color: domain.color }}
                  >
                    {domain.code} · {lesson.subtopic}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--pass)' }}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mastered
                    </span>
                  ) : (
                    <span className="text-xs text-muted font-mono-num">{lesson.readMinutes} min</span>
                  )}
                </div>

                <h2 className="text-base font-bold text-primary leading-snug">{lesson.title}</h2>
                <p className="text-xs sm:text-sm text-secondary mt-1.5 line-clamp-2 leading-relaxed">
                  {lesson.summary}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-muted pt-3 border-t border-line">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {lesson.keyPoints.length} key points
                  {lesson.comparison ? ' · Comparison table' : ''}
                </span>
                <span>{lesson.quickCheckIds.length} check Qs</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
