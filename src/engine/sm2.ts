import type { FlashcardProgress, FlashcardSeed, SM2Grade } from '../types/study';

const DAY_MS = 24 * 60 * 60 * 1000;

export function createDefaultCardProgress(id: string): FlashcardProgress {
  return {
    id,
    reps: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    lapses: 0,
    dueAt: new Date(0).toISOString(),
  };
}

/**
 * Pure SM-2 spaced repetition scheduler.
 * Updates reps, interval (days), ease factor, and next due timestamp.
 */
export function reviewCardSM2(
  current: FlashcardProgress | undefined,
  id: string,
  grade: SM2Grade,
  now: Date = new Date(),
): FlashcardProgress {
  const prev = current ?? createDefaultCardProgress(id);
  let { reps, intervalDays, easeFactor, lapses } = prev;

  if (grade === 'again') {
    reps = 0;
    intervalDays = 0.01; // Re-show shortly (~15 min) / stays due today
    lapses += 1;
    easeFactor = Math.max(1.3, +(easeFactor - 0.2).toFixed(2));
  } else if (grade === 'hard') {
    if (reps === 0) {
      intervalDays = 1;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
    }
    reps += 1;
    easeFactor = Math.max(1.3, +(easeFactor - 0.15).toFixed(2));
  } else if (grade === 'good') {
    if (reps === 0) {
      intervalDays = 1;
    } else if (reps === 1) {
      intervalDays = 4;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    reps += 1;
  } else {
    // easy
    if (reps === 0) {
      intervalDays = 4;
    } else if (reps === 1) {
      intervalDays = 7;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor * 1.3);
    }
    reps += 1;
    easeFactor = Math.min(3.0, +(easeFactor + 0.15).toFixed(2));
  }

  const dueAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();

  return {
    ...prev,
    id,
    reps,
    intervalDays,
    easeFactor,
    lapses,
    dueAt,
    lastReviewedAt: now.toISOString(),
  };
}

export function previewIntervalLabel(
  current: FlashcardProgress | undefined,
  id: string,
  grade: SM2Grade,
): string {
  const next = reviewCardSM2(current, id, grade);
  if (grade === 'again') return '15m';
  if (next.intervalDays < 1) return '<1d';
  if (next.intervalDays === 1) return '1d';
  if (next.intervalDays < 30) return `${next.intervalDays}d`;
  return `${Math.round(next.intervalDays / 30)}mo`;
}

export function getDueCards(
  cards: FlashcardSeed[],
  progressMap: Record<string, FlashcardProgress>,
  now: Date = new Date(),
): FlashcardSeed[] {
  const nowMs = now.getTime();
  return cards
    .filter((card) => {
      const p = progressMap[card.id];
      if (!p) return true;
      return new Date(p.dueAt).getTime() <= nowMs;
    })
    .sort((a, b) => {
      // Missed-question cards first, then overdue cards
      const aMissed = a.source === 'missed' ? 0 : 1;
      const bMissed = b.source === 'missed' ? 0 : 1;
      if (aMissed !== bMissed) return aMissed - bMissed;
      const aDue = progressMap[a.id] ? new Date(progressMap[a.id].dueAt).getTime() : 0;
      const bDue = progressMap[b.id] ? new Date(progressMap[b.id].dueAt).getTime() : 0;
      return aDue - bDue;
    });
}
