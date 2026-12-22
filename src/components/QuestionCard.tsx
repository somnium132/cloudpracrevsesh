import { useEffect, useState } from 'react';
import { CheckCircle2, Flag, Lightbulb, Sparkles, XCircle } from 'lucide-react';
import { DOMAIN_MAP } from '../data/domains';
import { explainQuestionWithAI } from '../engine/aiExplainer';
import { useStudy } from '../store/useStudyStore';
import type { Question } from '../types/study';

interface QuestionCardProps {
  question: Question;
  index?: number;
  total?: number;
  selectedIds: string[];
  onChangeSelection: (ids: string[]) => void;
  revealed: boolean;
  onSubmit?: () => void;
  onNext?: () => void;
  flagged?: boolean;
  onToggleFlag?: () => void;
  confidence?: 'sure' | 'guess';
  onChangeConfidence?: (c: 'sure' | 'guess') => void;
  showEliminate?: boolean;
  submitLabel?: string;
  nextLabel?: string;
  examMode?: boolean;
}

export default function QuestionCard({
  question,
  index,
  total,
  selectedIds,
  onChangeSelection,
  revealed,
  onSubmit,
  onNext,
  flagged = false,
  onToggleFlag,
  confidence,
  onChangeConfidence,
  showEliminate = true,
  submitLabel = 'Check answer',
  nextLabel = 'Next question',
  examMode = false,
}: QuestionCardProps) {
  const { state } = useStudy();
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const domain = DOMAIN_MAP[question.domainId];
  const isMulti = Boolean(question.multiSelect);
  const requiredCount = question.selectCount ?? (isMulti ? 2 : 1);
  const hasAiKey = Boolean(state.preferences.aiApiKeyPlaceholder?.trim());

  // Reset eliminated choices and AI notes on new question
  useEffect(() => {
    setEliminated([]);
    setAiNote(null);
    setAiError(null);
  }, [question.id]);

  const askAi = async (style: 'eli5' | 'trap') => {
    setAiBusy(true);
    setAiError(null);
    try {
      const text = await explainQuestionWithAI(
        question,
        {
          provider: state.preferences.aiProvider ?? 'gemini',
          apiKey: state.preferences.aiApiKeyPlaceholder ?? '',
        },
        style,
      );
      setAiNote(text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI explanation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const toggleOption = (id: string) => {
    if (revealed) return;
    if (isMulti) {
      if (selectedIds.includes(id)) {
        onChangeSelection(selectedIds.filter((x) => x !== id));
      } else if (selectedIds.length < requiredCount) {
        onChangeSelection([...selectedIds, id]);
      } else {
        onChangeSelection([...selectedIds.slice(1), id]);
      }
    } else {
      onChangeSelection([id]);
    }
  };

  const toggleEliminate = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (revealed) return;
    setEliminated((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Keyboard shortcuts: 1-5 to toggle options, Enter to check/next, F to flag
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= question.options.length && !revealed) {
        toggleOption(question.options[num - 1].id);
      } else if (e.key.toLowerCase() === 'f' && onToggleFlag) {
        onToggleFlag();
      } else if (e.key === 'Enter' && !examMode) {
        if (!revealed && selectedIds.length === requiredCount && onSubmit) {
          onSubmit();
        } else if (revealed && onNext) {
          onNext();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const isCorrectAnswer =
    revealed &&
    selectedIds.length === question.correctIds.length &&
    question.correctIds.every((id) => selectedIds.includes(id));

  return (
    <div className="surface rounded-2xl p-5 sm:p-7">
      {/* Meta header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          {index !== undefined && total !== undefined && (
            <span className="font-mono-num text-xs font-semibold text-primary px-2.5 py-1 rounded-md surface-raised">
              {index + 1} / {total}
            </span>
          )}
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-md"
            style={{ backgroundColor: `${domain.color}20`, color: domain.color }}
          >
            {domain.code} · {domain.shortTitle}
          </span>
          <span className="text-xs text-muted">{question.subtopic}</span>
        </div>

        {onToggleFlag && (
          <button
            onClick={onToggleFlag}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors"
            style={{
              borderColor: flagged ? 'var(--accent)' : 'var(--border)',
              backgroundColor: flagged ? 'var(--accent-soft)' : 'transparent',
              color: flagged ? 'var(--accent-bright)' : 'var(--text-secondary)',
            }}
          >
            <Flag className="w-3.5 h-3.5" />
            {flagged ? 'Flagged' : 'Flag for review'}
          </button>
        )}
      </div>

      {/* Stem */}
      <h2 className="text-lg sm:text-[19px] font-semibold leading-snug text-primary max-w-[70ch] mb-2">
        {question.prompt}
      </h2>
      {isMulti && (
        <p className="text-xs font-medium mb-4" style={{ color: 'var(--accent-bright)' }}>
          Choose {requiredCount} answers ({selectedIds.length}/{requiredCount} selected)
        </p>
      )}
      {!isMulti && <div className="mb-4" />}

      {/* Options */}
      <div className="space-y-2.5">
        {question.options.map((opt, idx) => {
          const isSelected = selectedIds.includes(opt.id);
          const isCorrect = question.correctIds.includes(opt.id);
          const isStruck = eliminated.includes(opt.id);

          let borderColor = 'var(--border)';
          let bgColor = 'var(--surface-raised)';
          let badgeColor = 'var(--text-secondary)';

          if (revealed) {
            if (isCorrect) {
              borderColor = 'var(--pass)';
              bgColor = 'var(--pass-soft)';
              badgeColor = 'var(--pass)';
            } else if (isSelected && !isCorrect) {
              borderColor = 'var(--gap)';
              bgColor = 'var(--gap-soft)';
              badgeColor = 'var(--gap)';
            }
          } else if (isSelected) {
            borderColor = 'var(--accent)';
            bgColor = 'var(--accent-soft)';
            badgeColor = 'var(--accent-bright)';
          }

          return (
            <div key={opt.id}>
              <button
                type="button"
                onClick={() => toggleOption(opt.id)}
                disabled={revealed}
                className="w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-colors"
                style={{
                  borderColor,
                  backgroundColor: bgColor,
                  opacity: !revealed && isStruck ? 0.5 : 1,
                }}
              >
                <span
                  className="font-mono-num text-xs font-semibold w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border"
                  style={{
                    borderColor,
                    color: badgeColor,
                    backgroundColor: 'var(--surface)',
                  }}
                >
                  {idx + 1}
                </span>

                <span
                  className={`flex-1 text-sm sm:text-[15px] leading-relaxed text-primary ${
                    !revealed && isStruck ? 'line-through' : ''
                  }`}
                >
                  {opt.text}
                </span>

                {revealed && isCorrect && (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--pass)' }} />
                )}
                {revealed && isSelected && !isCorrect && (
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--gap)' }} />
                )}

                {!revealed && showEliminate && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => toggleEliminate(e, opt.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') toggleEliminate(e as unknown as React.MouseEvent, opt.id);
                    }}
                    className="text-[11px] text-muted hover:text-primary px-1.5 py-0.5 rounded shrink-0"
                    title="Cross out option"
                  >
                    {isStruck ? 'Restore' : 'Strike'}
                  </span>
                )}
              </button>

              {revealed && !isCorrect && opt.whyWrong && (isSelected || !isCorrectAnswer) && (
                <p className="text-xs text-muted mt-1 ml-10 max-w-[68ch]">
                  Why not: {opt.whyWrong}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Confidence tagging (Sure vs Guess) */}
      {!revealed && onChangeConfidence && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted mr-1">Confidence:</span>
          {(['sure', 'guess'] as const).map((level) => {
            const active = confidence === level;
            const color = level === 'sure' ? 'var(--pass)' : 'var(--accent-bright)';
            const bg = level === 'sure' ? 'var(--pass-soft)' : 'var(--accent-soft)';
            return (
              <button
                key={level}
                type="button"
                onClick={() => onChangeConfidence(level)}
                className="px-3 py-1 rounded-lg border font-medium transition-colors"
                style={{
                  borderColor: active ? color : 'var(--border)',
                  backgroundColor: active ? bg : 'transparent',
                  color: active ? color : 'var(--text-secondary)',
                }}
              >
                {level === 'sure' ? 'Sure' : 'Guess'}
              </button>
            );
          })}
        </div>
      )}

      {/* Feedback box */}
      {revealed && (
        <div
          className="mt-5 rounded-xl p-4 border"
          style={{
            backgroundColor: isCorrectAnswer ? 'var(--pass-soft)' : 'var(--gap-soft)',
            borderColor: isCorrectAnswer ? 'var(--pass)' : 'var(--gap)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 font-semibold text-sm text-primary">
              {isCorrectAnswer ? (
                <>
                  <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--pass)' }} />
                  {confidence === 'guess' ? 'Correct (marked as Guess)' : 'Correct'}
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" style={{ color: 'var(--gap)' }} />
                  Not quite — added to your review flashcards
                </>
              )}
            </div>
            {hasAiKey && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => askAi('eli5')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-line text-primary hover:border-[var(--accent)] disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  {aiBusy ? 'Thinking…' : 'Explain simply'}
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => askAi('trap')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-line text-secondary hover:text-primary disabled:opacity-50"
                >
                  Trap hook
                </button>
              </div>
            )}
          </div>
          <p className="text-sm leading-relaxed text-secondary max-w-[70ch]">{question.explanation}</p>
          {question.examTip && (
            <div className="mt-3 flex items-start gap-2 text-xs text-primary">
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
              <span>Exam tip: {question.examTip}</span>
            </div>
          )}
          {aiError && (
            <p className="mt-2.5 text-xs" style={{ color: 'var(--gap)' }}>
              {aiError}
            </p>
          )}
          {aiNote && (
            <div
              className="mt-3 rounded-lg p-3 text-xs sm:text-sm leading-relaxed text-primary border whitespace-pre-line"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold mb-1" style={{ color: 'var(--accent-bright)' }}>
                <Sparkles className="w-3 h-3" />
                AI Tutor
              </div>
              <div>{aiNote}</div>
            </div>
          )}
        </div>
      )}

      {/* Actions for interactive practice */}
      {!examMode && (onSubmit || onNext) && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
          <div className="text-xs text-muted hidden sm:block">
            Keys: <span className="font-mono-num">1–{question.options.length}</span> pick ·{' '}
            <span className="font-mono-num">Enter</span> continue
          </div>
          {!revealed && onSubmit ? (
            <button
              onClick={onSubmit}
              disabled={selectedIds.length !== requiredCount}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-40 ml-auto"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              {submitLabel}
            </button>
          ) : (
            onNext && (
              <button
                onClick={onNext}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold ml-auto"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                {nextLabel}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
