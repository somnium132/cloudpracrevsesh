import { useMemo, useState } from 'react';
import { Calendar, Clock, Sparkles } from 'lucide-react';
import { buildDiagnosticQuestions } from '../engine/sessionBuilder';
import { useStudy } from '../store/useStudyStore';
import QuestionCard from './QuestionCard';

const BUDGETS: Array<15 | 20 | 30 | 45> = [15, 20, 30, 45];

export default function OnboardingModal() {
  const { questions, updatePreferences, recordAttempt } = useStudy();
  const [step, setStep] = useState<'goal' | 'diagnostic'>('goal');
  const [name, setName] = useState('Cloud Learner');
  const [dailyMinutes, setDailyMinutes] = useState<15 | 20 | 30 | 45>(20);
  const [examDate, setExamDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const diagnostic = useMemo(() => buildDiagnosticQuestions(questions, 2), [questions]);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);

  const finishSetup = (didDiagnostic: boolean) => {
    updatePreferences({
      learnerName: name.trim() || 'Cloud Learner',
      dailyMinutes,
      examDate: examDate || null,
      onboardingComplete: true,
      diagnosticComplete: didDiagnostic,
    });
  };

  const currentQ = diagnostic[qIdx];

  const handleCheckDiagnostic = () => {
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
      source: 'diagnostic',
    });
    setRevealed(true);
  };

  const handleNextDiagnostic = () => {
    if (qIdx + 1 >= diagnostic.length) {
      finishSetup(true);
      return;
    }
    setQIdx((i) => i + 1);
    setSelected([]);
    setRevealed(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-start sm:items-center justify-center"
      style={{ backgroundColor: 'rgba(6, 10, 16, 0.78)', backdropFilter: 'blur(6px)' }}
    >
      <div className="w-full max-w-2xl py-4">
        {step === 'goal' ? (
          <div className="surface rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-6">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                CP
              </div>
              <div>
                <h1 className="text-xl font-bold text-primary leading-tight">
                  Set up your CLF-C02 study plan
                </h1>
                <p className="text-xs text-muted">Everything stays locally in your browser.</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-primary mb-1.5" htmlFor="ob-name">
                  Display name
                </label>
                <input
                  id="ob-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary"
                  style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
                  placeholder="How should we greet you?"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-primary mb-1.5" htmlFor="ob-date">
                  <Calendar className="w-4 h-4 text-muted" />
                  Target exam date
                </label>
                <input
                  id="ob-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
                  style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
                />
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-primary mb-2">
                  <Clock className="w-4 h-4 text-muted" />
                  Daily study time
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {BUDGETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDailyMinutes(m)}
                      className="py-2.5 rounded-lg text-sm font-semibold border font-mono-num transition-colors"
                      style={{
                        borderColor: dailyMinutes === m ? 'var(--accent)' : 'var(--border)',
                        backgroundColor:
                          dailyMinutes === m ? 'var(--accent-soft)' : 'var(--surface-raised)',
                        color: dailyMinutes === m ? 'var(--accent-bright)' : 'var(--text)',
                      }}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-end">
              <button
                type="button"
                onClick={() => finishSetup(false)}
                className="px-4 py-2.5 rounded-lg text-sm font-medium border border-line text-secondary hover:text-primary"
              >
                Skip baseline quiz
              </button>
              <button
                type="button"
                onClick={() => setStep('diagnostic')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <Sparkles className="w-4 h-4" />
                Run {diagnostic.length}-question baseline
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="text-sm font-medium text-white">Quick CLF-C02 baseline</div>
              <button
                type="button"
                onClick={() => finishSetup(false)}
                className="text-xs text-slate-300 hover:text-white underline"
              >
                Finish later
              </button>
            </div>
            {currentQ && (
              <QuestionCard
                question={currentQ}
                index={qIdx}
                total={diagnostic.length}
                selectedIds={selected}
                onChangeSelection={setSelected}
                revealed={revealed}
                onSubmit={handleCheckDiagnostic}
                onNext={handleNextDiagnostic}
                showEliminate={false}
                nextLabel={qIdx + 1 >= diagnostic.length ? 'Open dashboard' : 'Next question'}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
