import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { calculateReadiness } from '../engine/readiness';
import { reviewCardSM2 } from '../engine/sm2';
import type {
  DailySessionRecord,
  DomainId,
  ExamAttempt,
  FlashcardSeed,
  Question,
  QuestionAttempt,
  ReadinessSummary,
  SM2Grade,
  StudyState,
  UserPreferences,
} from '../types/study';
import { LESSONS } from '../data/lessons';
import { ALL_QUESTIONS } from '../data/questions';
import { CORE_FLASHCARDS } from '../data/flashcards';

const STORAGE_KEY = 'cloudprep_clf_c02_state_v1';

function todayKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function defaultExamDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return todayKey(d);
}

export function createInitialState(): StudyState {
  return {
    version: 1,
    preferences: {
      examDate: defaultExamDate(),
      dailyMinutes: 20,
      theme: 'dark',
      onboardingComplete: false,
      diagnosticComplete: false,
      learnerName: 'Cloud Learner',
    },
    attempts: [],
    flashcards: {},
    customCards: [],
    masteredLessonIds: [],
    examHistory: [],
    dailySessions: [],
    streakDays: 0,
    lastStudyDate: null,
    weeklyMinutes: {},
  };
}

function loadState(): StudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      preferences: {
        ...base.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

function updateStreak(state: StudyState, dateStr: string): { streakDays: number; lastStudyDate: string } {
  if (state.lastStudyDate === dateStr) {
    return { streakDays: Math.max(1, state.streakDays), lastStudyDate: dateStr };
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (state.lastStudyDate === todayKey(yesterday)) {
    return { streakDays: state.streakDays + 1, lastStudyDate: dateStr };
  }
  return { streakDays: 1, lastStudyDate: dateStr };
}

function questionToFlashcard(q: Question): FlashcardSeed {
  const correctLabels = q.options
    .filter((o) => q.correctIds.includes(o.id))
    .map((o) => o.text)
    .join(' / ');
  return {
    id: `missed-${q.id}`,
    domainId: q.domainId,
    subtopic: q.subtopic,
    service: q.services[0],
    front: q.prompt,
    back: `${correctLabels}\n\n${q.explanation}`,
    source: 'missed',
    questionId: q.id,
  };
}

interface StudyContextValue {
  state: StudyState;
  readiness: ReadinessSummary;
  allCards: FlashcardSeed[];
  questions: Question[];
  lessons: typeof LESSONS;
  missedQuestionIds: string[];
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  recordAttempt: (attempt: Omit<QuestionAttempt, 'answeredAt'>, addCardOnMiss?: boolean) => void;
  reviewCard: (cardId: string, grade: SM2Grade) => void;
  toggleBookmarkCard: (cardId: string) => void;
  addMissedQuestionsToCards: (questionIds: string[]) => number;
  toggleLessonMastered: (lessonId: string) => void;
  recordExamAttempt: (attempt: Omit<ExamAttempt, 'id' | 'completedAt'>) => ExamAttempt;
  recordDailySession: (record: Omit<DailySessionRecord, 'date' | 'completedAt'>) => void;
  logMinutes: (minutes: number) => void;
  exportData: () => string;
  importData: (json: string) => { ok: boolean; error?: string };
  resetProgress: () => void;
  isMissedQuestion: (id: string) => boolean;
  getLastDomainAccuracy: (id: DomainId) => number;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudyState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences.theme]);

  const allCards = useMemo<FlashcardSeed[]>(() => {
    const existingIds = new Set(CORE_FLASHCARDS.map((c) => c.id));
    const uniqueCustom = state.customCards.filter((c) => !existingIds.has(c.id));
    return [...uniqueCustom, ...CORE_FLASHCARDS];
  }, [state.customCards]);

  const readiness = useMemo(
    () => calculateReadiness(state, ALL_QUESTIONS, LESSONS, allCards),
    [state, allCards],
  );

  const missedQuestionIds = useMemo(() => {
    const last = new Map<string, boolean>();
    for (const a of state.attempts) {
      last.set(a.questionId, a.correct);
    }
    return Array.from(last.entries())
      .filter(([, correct]) => !correct)
      .map(([id]) => id);
  }, [state.attempts]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const recordAttempt = useCallback(
    (attempt: Omit<QuestionAttempt, 'answeredAt'>, addCardOnMiss = true) => {
      const answeredAt = new Date().toISOString();
      const today = todayKey();
      setState((prev) => {
        const nextAttempts: QuestionAttempt[] = [
          ...prev.attempts,
          { ...attempt, answeredAt },
        ];
        let nextCustom = prev.customCards;
        let nextFlashcards = prev.flashcards;

        if (!attempt.correct && addCardOnMiss) {
          const question = ALL_QUESTIONS.find((q) => q.id === attempt.questionId);
          if (question) {
            const cardId = `missed-${question.id}`;
            if (!nextCustom.some((c) => c.id === cardId)) {
              nextCustom = [questionToFlashcard(question), ...nextCustom];
            }
            nextFlashcards = {
              ...nextFlashcards,
              [cardId]: {
                ...(nextFlashcards[cardId] ?? {
                  id: cardId,
                  reps: 0,
                  intervalDays: 0,
                  easeFactor: 2.5,
                  lapses: 0,
                  dueAt: new Date(0).toISOString(),
                }),
                dueAt: new Date(0).toISOString(),
              },
            };
          }
        }

        const streak = updateStreak(prev, today);
        return {
          ...prev,
          attempts: nextAttempts,
          customCards: nextCustom,
          flashcards: nextFlashcards,
          ...streak,
        };
      });
    },
    [],
  );

  const reviewCard = useCallback((cardId: string, grade: SM2Grade) => {
    const today = todayKey();
    setState((prev) => {
      const updated = reviewCardSM2(prev.flashcards[cardId], cardId, grade);
      const streak = updateStreak(prev, today);
      return {
        ...prev,
        flashcards: { ...prev.flashcards, [cardId]: updated },
        weeklyMinutes: {
          ...prev.weeklyMinutes,
          [today]: (prev.weeklyMinutes[today] ?? 0) + 0.5,
        },
        ...streak,
      };
    });
  }, []);

  const toggleBookmarkCard = useCallback((cardId: string) => {
    setState((prev) => {
      const existing = prev.flashcards[cardId] ?? {
        id: cardId,
        reps: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lapses: 0,
        dueAt: new Date(0).toISOString(),
      };
      return {
        ...prev,
        flashcards: {
          ...prev.flashcards,
          [cardId]: { ...existing, bookmarked: !existing.bookmarked },
        },
      };
    });
  }, []);

  const addMissedQuestionsToCards = useCallback((questionIds: string[]) => {
    let added = 0;
    setState((prev) => {
      const existingIds = new Set(prev.customCards.map((c) => c.id));
      const newCards: FlashcardSeed[] = [];
      const nextFlashcards = { ...prev.flashcards };
      for (const qId of questionIds) {
        const q = ALL_QUESTIONS.find((item) => item.id === qId);
        if (!q) continue;
        const cid = `missed-${q.id}`;
        if (!existingIds.has(cid)) {
          newCards.push(questionToFlashcard(q));
          added += 1;
        }
        nextFlashcards[cid] = {
          ...(nextFlashcards[cid] ?? {
            id: cid,
            reps: 0,
            intervalDays: 0,
            easeFactor: 2.5,
            lapses: 0,
            dueAt: new Date(0).toISOString(),
          }),
          dueAt: new Date(0).toISOString(),
        };
      }
      return {
        ...prev,
        customCards: [...newCards, ...prev.customCards],
        flashcards: nextFlashcards,
      };
    });
    return added;
  }, []);

  const toggleLessonMastered = useCallback((lessonId: string) => {
    const today = todayKey();
    setState((prev) => {
      const exists = prev.masteredLessonIds.includes(lessonId);
      const next = exists
        ? prev.masteredLessonIds.filter((id) => id !== lessonId)
        : [...prev.masteredLessonIds, lessonId];
      const streak = updateStreak(prev, today);
      return {
        ...prev,
        masteredLessonIds: next,
        weeklyMinutes: exists
          ? prev.weeklyMinutes
          : { ...prev.weeklyMinutes, [today]: (prev.weeklyMinutes[today] ?? 0) + 3 },
        ...streak,
      };
    });
  }, []);

  const recordExamAttempt = useCallback((attempt: Omit<ExamAttempt, 'id' | 'completedAt'>) => {
    const full: ExamAttempt = {
      ...attempt,
      id: `exam-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    const today = todayKey();
    setState((prev) => {
      const streak = updateStreak(prev, today);
      const mins = Math.max(1, Math.round(attempt.durationSeconds / 60));
      return {
        ...prev,
        examHistory: [full, ...prev.examHistory],
        weeklyMinutes: {
          ...prev.weeklyMinutes,
          [today]: (prev.weeklyMinutes[today] ?? 0) + mins,
        },
        ...streak,
      };
    });
    return full;
  }, []);

  const recordDailySession = useCallback(
    (record: Omit<DailySessionRecord, 'date' | 'completedAt'>) => {
      const today = todayKey();
      const entry: DailySessionRecord = {
        ...record,
        date: today,
        completedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const streak = updateStreak(prev, today);
        return {
          ...prev,
          dailySessions: [entry, ...prev.dailySessions],
          weeklyMinutes: {
            ...prev.weeklyMinutes,
            [today]: (prev.weeklyMinutes[today] ?? 0) + record.minutesCompleted,
          },
          ...streak,
        };
      });
    },
    [],
  );

  const logMinutes = useCallback((minutes: number) => {
    const today = todayKey();
    setState((prev) => ({
      ...prev,
      weeklyMinutes: {
        ...prev.weeklyMinutes,
        [today]: (prev.weeklyMinutes[today] ?? 0) + minutes,
      },
    }));
  }, []);

  const exportData = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importData = useCallback((json: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(json) as Partial<StudyState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.preferences) {
        return { ok: false, error: 'File does not look like a CloudPrep backup.' };
      }
      const base = createInitialState();
      setState({
        ...base,
        ...parsed,
        preferences: { ...base.preferences, ...parsed.preferences },
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  const resetProgress = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
  }, []);

  const isMissedQuestion = useCallback(
    (id: string) => missedQuestionIds.includes(id),
    [missedQuestionIds],
  );

  const getLastDomainAccuracy = useCallback(
    (id: DomainId) => readiness.domains[id].accuracy,
    [readiness],
  );

  const value: StudyContextValue = {
    state,
    readiness,
    allCards,
    questions: ALL_QUESTIONS,
    lessons: LESSONS,
    missedQuestionIds,
    updatePreferences,
    recordAttempt,
    reviewCard,
    toggleBookmarkCard,
    addMissedQuestionsToCards,
    toggleLessonMastered,
    recordExamAttempt,
    recordDailySession,
    logMinutes,
    exportData,
    importData,
    resetProgress,
    isMissedQuestion,
    getLastDomainAccuracy,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
