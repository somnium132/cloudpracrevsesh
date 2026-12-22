import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Layers,
  Target,
  Zap,
} from 'lucide-react';
import { DOMAINS } from '../data/domains';
import { buildDailySession } from '../engine/sessionBuilder';
import { getDueCards } from '../engine/sm2';
import { useStudy } from '../store/useStudyStore';
import ReadinessGauge from '../components/ReadinessGauge';

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  return diff;
}

export default function Dashboard() {
  const { state, readiness, allCards, questions, lessons, missedQuestionIds } = useStudy();

  const dueCards = useMemo(
    () => getDueCards(allCards, state.flashcards),
    [allCards, state.flashcards],
  );

  const sessionPlan = useMemo(
    () => buildDailySession(state, readiness, questions, lessons, allCards),
    [state, readiness, questions, lessons, allCards],
  );

  const countdown = daysUntil(state.preferences.examDate);
  const todayKey = new Date().toISOString().slice(0, 10);
  const studiedToday = Math.round(state.weeklyMinutes[todayKey] ?? 0);
  const lastExam = state.examHistory[0];

  const weeklyDays = useMemo(() => {
    const out: Array<{ label: string; minutes: number; isToday: boolean }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push({
        label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        minutes: Math.round(state.weeklyMinutes[key] ?? 0),
        isToday: i === 0,
      });
    }
    return out;
  }, [state.weeklyMinutes]);

  const maxMinutes = Math.max(state.preferences.dailyMinutes, ...weeklyDays.map((w) => w.minutes), 10);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary">
            Welcome back, {state.preferences.learnerName}
          </h1>
          <p className="text-sm text-secondary mt-1">{sessionPlan.rationale}</p>
        </div>

        <div className="flex items-center gap-2.5 text-sm">
          {countdown !== null && (
            <div className="surface-raised px-3 py-1.5 rounded-lg inline-flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-muted" />
              <span className="font-mono-num font-semibold text-primary">
                {countdown > 0 ? `${countdown}d` : countdown === 0 ? 'Today' : 'Past'}
              </span>
              <span className="text-muted text-xs">to exam</span>
            </div>
          )}
          <div className="surface-raised px-3 py-1.5 rounded-lg inline-flex items-center gap-2">
            <span className="font-mono-num font-semibold text-primary">
              {studiedToday}/{state.preferences.dailyMinutes}m
            </span>
            <span className="text-muted text-xs">today</span>
          </div>
        </div>
      </div>

      {/* Focal Readiness Instrument + Today's Adaptive Session */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="surface rounded-2xl p-6 lg:col-span-5 flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-primary">Readiness score</h2>
            <span className="text-xs text-muted font-mono-num">Pass ≥ 700 · Safe ≥ 750</span>
          </div>
          <ReadinessGauge
            scaledScore={readiness.scaledScore}
            percent={readiness.overallPercent}
            band={readiness.band}
          />
          <p className="text-xs text-muted text-center mt-4 max-w-[34ch]">
            Weighted by official CLF-C02 exam domains (34% Tech, 30% Security, 24% Concepts, 12% Billing).
          </p>
        </section>

        <section
          className="surface rounded-2xl p-6 lg:col-span-7 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.08), transparent 48%)',
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-bold text-primary">Today’s adaptive session</h2>
              <span className="font-mono-num text-xs font-semibold px-2.5 py-0.5 rounded-full surface-raised text-secondary">
                ~{sessionPlan.estimatedMinutes} min
              </span>
            </div>
            <p className="text-sm text-secondary mb-5">
              Focus domain:{' '}
              <span className="font-semibold text-primary">
                {sessionPlan.focusDomain.code} {sessionPlan.focusDomain.title}
              </span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="surface-raised rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <Layers className="w-4 h-4" style={{ color: 'var(--info)' }} />
                  <span className="font-mono-num text-[11px] text-muted">01</span>
                </div>
                <div className="font-mono-num text-xl font-bold text-primary">
                  {sessionPlan.dueCards.length}
                </div>
                <div className="text-xs text-muted mt-0.5">Warm-up flashcards</div>
              </div>
              <div className="surface-raised rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <span className="font-mono-num text-[11px] text-muted">02</span>
                </div>
                <div className="text-sm font-semibold text-primary leading-snug line-clamp-2 min-h-[2.4rem]">
                  {sessionPlan.lesson ? sessionPlan.lesson.title : 'All lessons done'}
                </div>
                <div className="text-xs text-muted mt-0.5">Micro-lesson</div>
              </div>
              <div className="surface-raised rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <Target className="w-4 h-4" style={{ color: 'var(--pass)' }} />
                  <span className="font-mono-num text-[11px] text-muted">03</span>
                </div>
                <div className="font-mono-num text-xl font-bold text-primary">
                  {sessionPlan.questions.length}
                </div>
                <div className="text-xs text-muted mt-0.5">Adaptive quiz items</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/session"
              className="btn-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all"
            >
              <Zap className="w-4 h-4" />
              Start today’s session
            </Link>
            <Link
              to="/exams"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border border-line text-secondary hover:text-primary"
            >
              <ClipboardCheck className="w-4 h-4" />
              Take mock exam
            </Link>
            {missedQuestionIds.length > 0 && (
              <Link
                to="/flashcards?filter=missed"
                className="text-xs font-medium underline underline-offset-4 ml-auto"
                style={{ color: 'var(--gap)' }}
              >
                Review {missedQuestionIds.length} missed
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* Domain Mastery Breakdown */}
      <section className="surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-primary">Domain readiness</h2>
            <p className="text-xs text-muted mt-0.5">
              Select a domain to drill targeted practice questions right away.
            </p>
          </div>
          <Link
            to="/analytics"
            className="text-xs font-medium inline-flex items-center gap-1 text-secondary hover:text-primary"
          >
            Full breakdown
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DOMAINS.map((domain) => {
            const stats = readiness.domains[domain.id];
            const barColor =
              stats.status === 'strong'
                ? 'var(--pass)'
                : stats.status === 'gap'
                  ? 'var(--gap)'
                  : stats.status === 'building'
                    ? 'var(--accent)'
                    : 'var(--border-strong)';

            return (
              <Link
                key={domain.id}
                to={`/exams?domain=${domain.id}`}
                className="surface-raised rounded-xl p-4 hover:border-[var(--border-strong)] transition-colors block"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: `${domain.color}20`, color: domain.color }}
                      >
                        {domain.code}
                      </span>
                      <span className="text-sm font-semibold text-primary">{domain.title}</span>
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {Math.round(domain.weight * 100)}% of exam · {stats.uniqueSeen}/{stats.totalQuestions} seen
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num text-lg font-bold text-primary">
                      {stats.readinessScore}%
                    </div>
                    <div className="text-[11px] text-muted">
                      {stats.attemptCount > 0 ? `${stats.accuracy}% acc` : 'Not started'}
                    </div>
                  </div>
                </div>
                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--ring-track)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${stats.readinessScore}%`, backgroundColor: barColor }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom strip: Weekly activity + quick counters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="surface rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-primary">Last 7 days</h2>
            <span className="text-xs text-muted font-mono-num">
              Goal: {state.preferences.dailyMinutes}m / day
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28">
            {weeklyDays.map((day, idx) => {
              const pct = Math.max(6, Math.round((day.minutes / maxMinutes) * 100));
              const metGoal = day.minutes >= state.preferences.dailyMinutes;
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="h-4 text-[11px] font-mono-num text-muted leading-none flex items-center">
                    {day.minutes > 0 ? `${day.minutes}` : ''}
                  </div>
                  <div className="w-full max-w-[34px] flex-1 flex items-end rounded-md overflow-hidden" style={{ backgroundColor: 'var(--ring-track)' }}>
                    <div
                      className="w-full rounded-md transition-all duration-300"
                      style={{
                        height: `${day.minutes > 0 ? pct : 6}%`,
                        backgroundColor: metGoal
                          ? 'var(--pass)'
                          : day.minutes > 0
                            ? 'var(--accent)'
                            : 'transparent',
                      }}
                    />
                  </div>
                  <span
                    className={`text-xs font-medium ${day.isToday ? 'text-primary' : 'text-muted'}`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="surface rounded-2xl p-6 lg:col-span-5 grid grid-cols-2 gap-3">
          <Link to="/flashcards" className="surface-raised rounded-xl p-4 hover:border-[var(--border-strong)] transition-colors">
            <div className="text-xs text-muted mb-1">Cards due</div>
            <div className="font-mono-num text-2xl font-bold text-primary">{dueCards.length}</div>
            <div className="text-xs text-secondary mt-1">Spaced review</div>
          </Link>
          <Link to="/learn" className="surface-raised rounded-xl p-4 hover:border-[var(--border-strong)] transition-colors">
            <div className="text-xs text-muted mb-1">Lessons done</div>
            <div className="font-mono-num text-2xl font-bold text-primary">
              {state.masteredLessonIds.length}/{lessons.length}
            </div>
            <div className="text-xs text-secondary mt-1">Micro-guides</div>
          </Link>
          <div className="surface-raised rounded-xl p-4">
            <div className="text-xs text-muted mb-1">Questions tried</div>
            <div className="font-mono-num text-2xl font-bold text-primary">{state.attempts.length}</div>
            <div className="text-xs text-secondary mt-1">Total attempts</div>
          </div>
          <Link to="/exams" className="surface-raised rounded-xl p-4 hover:border-[var(--border-strong)] transition-colors">
            <div className="text-xs text-muted mb-1">Last mock</div>
            <div className="font-mono-num text-2xl font-bold text-primary">
              {lastExam ? lastExam.scaledScore : '—'}
            </div>
            <div className="text-xs text-secondary mt-1">
              {lastExam ? (lastExam.passed ? 'Passed' : 'Keep practicing') : 'None yet'}
            </div>
          </Link>
        </section>
      </div>
    </div>
  );
}
