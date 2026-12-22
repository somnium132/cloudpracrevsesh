import { Link } from 'react-router-dom';
import { AlertCircle, HelpCircle, TrendingUp } from 'lucide-react';
import { DOMAINS, DOMAIN_MAP } from '../data/domains';
import { useStudy } from '../store/useStudyStore';

export default function Analytics() {
  const { state, readiness, questions, addMissedQuestionsToCards } = useStudy();
  const topRisk = readiness.rankedRisks[0];
  const overallAccuracy =
    state.attempts.length > 0
      ? Math.round((state.attempts.filter((a) => a.correct).length / state.attempts.length) * 100)
      : 0;

  const luckyGuesses = (() => {
    const seen = new Set<string>();
    const list: typeof state.attempts = [];
    for (let i = state.attempts.length - 1; i >= 0; i--) {
      const a = state.attempts[i];
      if (a.correct && a.confidence === 'guess' && !seen.has(a.questionId)) {
        seen.add(a.questionId);
        list.push(a);
      }
    }
    return list;
  })();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Gap analysis</h1>
        <p className="text-sm text-secondary mt-1">
          Risks are ranked by <span className="font-mono-num text-primary">exam weight × gap</span> so high-value domains always come first.
        </p>
      </div>

      {/* Top stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface rounded-2xl p-5">
          <div className="text-xs text-muted">Estimated score</div>
          <div className="font-mono-num text-3xl font-bold text-primary mt-1">
            {readiness.scaledScore}
          </div>
          <div className="text-xs text-secondary mt-1">{readiness.band}</div>
        </div>
        <div className="surface rounded-2xl p-5">
          <div className="text-xs text-muted">Overall accuracy</div>
          <div className="font-mono-num text-3xl font-bold text-primary mt-1">
            {state.attempts.length > 0 ? `${overallAccuracy}%` : '—'}
          </div>
          <div className="text-xs text-secondary mt-1">
            {state.attempts.length} total answers
          </div>
        </div>
        <div className="surface rounded-2xl p-5">
          <div className="text-xs text-muted">Daily sessions</div>
          <div className="font-mono-num text-3xl font-bold text-primary mt-1">
            {state.dailySessions.length}
          </div>
          <div className="text-xs text-secondary mt-1">{state.streakDays}d streak</div>
        </div>
        <div className="surface rounded-2xl p-5">
          <div className="text-xs text-muted">Biggest exam risk</div>
          <div className="text-lg font-bold text-primary mt-1.5 leading-tight">
            {topRisk ? DOMAIN_MAP[topRisk.domainId].code : '—'}{' '}
            <span className="text-sm font-medium text-secondary">
              {topRisk ? DOMAIN_MAP[topRisk.domainId].shortTitle : ''}
            </span>
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--gap)' }}>
            {topRisk ? `${Math.round(topRisk.weight * 100)}% weight · ${topRisk.readinessScore}% ready` : ''}
          </div>
        </div>
      </div>

      {/* Priority domain risk ranking */}
      <section className="surface rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-4 h-4" style={{ color: 'var(--gap)' }} />
          <h2 className="text-base font-bold text-primary">Domain priority ranking</h2>
        </div>

        <div className="space-y-4">
          {readiness.rankedRisks.map((entry, idx) => {
            const domain = DOMAIN_MAP[entry.domainId];
            return (
              <div key={entry.domainId} className="surface-raised rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num text-xs font-bold text-muted w-5">
                      #{idx + 1}
                    </span>
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded"
                      style={{ backgroundColor: `${domain.color}20`, color: domain.color }}
                    >
                      {domain.code}
                    </span>
                    <span className="text-sm font-semibold text-primary">{domain.title}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-muted font-mono-num">
                      Risk {Math.round(entry.riskWeight)}
                    </span>
                    <Link
                      to={`/exams?domain=${entry.domainId}`}
                      className="font-semibold underline underline-offset-4"
                      style={{ color: 'var(--accent-bright)' }}
                    >
                      Drill now
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-muted mb-1">Quiz accuracy</div>
                    <div className="font-mono-num font-semibold text-primary">
                      {entry.attemptCount > 0 ? `${entry.accuracy}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted mb-1">Card mastery</div>
                    <div className="font-mono-num font-semibold text-primary">
                      {entry.cardMastery}%
                    </div>
                  </div>
                  <div>
                    <div className="text-muted mb-1">Lesson mastery</div>
                    <div className="font-mono-num font-semibold text-primary">
                      {entry.lessonMastery}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weakest subtopics */}
      <section className="surface rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-base font-bold text-primary">Sub-topics needing work</h2>
        </div>

        {readiness.weakSubtopics.length === 0 ? (
          <p className="text-sm text-secondary">
            Answer more questions (via Today’s session or Practice exams) to unlock sub-topic diagnostics.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="text-muted border-b border-line">
                <tr>
                  <th className="py-2 pr-4 font-medium">Sub-topic</th>
                  <th className="py-2 pr-4 font-medium">Domain</th>
                  <th className="py-2 pr-4 font-medium">Accuracy</th>
                  <th className="py-2 font-medium text-right">Attempts</th>
                </tr>
              </thead>
              <tbody>
                {readiness.weakSubtopics.map((st) => {
                  const d = DOMAIN_MAP[st.domainId];
                  return (
                    <tr key={`${st.domainId}-${st.subtopic}`} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-4 font-medium text-primary">{st.subtopic}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded"
                          style={{ backgroundColor: `${d.color}20`, color: d.color }}
                        >
                          {d.code}
                        </span>
                      </td>
                      <td
                        className="py-2.5 pr-4 font-mono-num font-bold"
                        style={{ color: st.accuracy < 60 ? 'var(--gap)' : 'var(--accent)' }}
                      >
                        {st.accuracy}%
                      </td>
                      <td className="py-2.5 text-right font-mono-num text-secondary">
                        {st.attempts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Lucky guesses */}
      <section className="surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-bold text-primary">
              Lucky guesses ({luckyGuesses.length})
            </h2>
          </div>
          {luckyGuesses.length > 0 && (
            <button
              onClick={() => addMissedQuestionsToCards(luckyGuesses.map((g) => g.questionId))}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-line text-primary hover:border-[var(--accent)]"
            >
              Send all to flashcards
            </button>
          )}
        </div>

        {luckyGuesses.length === 0 ? (
          <p className="text-sm text-secondary">
            Tag answers as <span className="font-semibold text-primary">Guess</span> during Practice Exams so lucky right answers show up here for review.
          </p>
        ) : (
          <div className="space-y-2">
            {luckyGuesses.slice(0, 6).map((g) => {
              const q = questions.find((item) => item.id === g.questionId);
              if (!q) return null;
              const d = DOMAIN_MAP[q.domainId];
              return (
                <div key={g.questionId} className="surface-raised rounded-xl p-3.5 text-xs sm:text-sm flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="text-[11px] font-semibold px-1.5 py-0.5 rounded mr-2"
                      style={{ backgroundColor: `${d.color}20`, color: d.color }}
                    >
                      {d.code}
                    </span>
                    <span className="text-primary">{q.prompt}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Weight reference */}
      <section className="surface-raised rounded-2xl p-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-secondary">
        <span className="font-semibold text-primary">CLF-C02 Official Weights:</span>
        {DOMAINS.map((d) => (
          <span key={d.id} className="font-mono-num">
            {d.code} {Math.round(d.weight * 100)}%
          </span>
        ))}
      </section>
    </div>
  );
}
