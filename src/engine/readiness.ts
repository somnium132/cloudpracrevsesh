import { DOMAINS, EXAM_SPECS } from '../data/domains';
import type {
  DomainId,
  DomainReadiness,
  FlashcardSeed,
  Lesson,
  Question,
  ReadinessSummary,
  StudyState,
} from '../types/study';

/**
 * Converts a weighted 0..100 readiness percentage to an approximate
 * AWS CLF-C02 scaled score (100..1000). Passing is 700 (~67% raw).
 */
export function percentToScaledScore(percent: number): number {
  const clamped = Math.max(0, Math.min(100, percent));
  // Smooth mapping matching AWS scaled range: 0% -> 100, 70% -> 730, 100% -> 1000
  return Math.round(
    EXAM_SPECS.minScaledScore + (clamped / 100) * (EXAM_SPECS.maxScaledScore - EXAM_SPECS.minScaledScore),
  );
}

/**
 * Computes recency-weighted accuracy for a set of attempts.
 * Newer attempts carry stronger weight so recent improvement moves the score faster.
 */
function weightedAccuracy(attempts: StudyState['attempts']): number {
  if (attempts.length === 0) return 0;
  // Take most recent 30 attempts per domain
  const recent = [...attempts]
    .sort((a, b) => new Date(b.answeredAt).getTime() - new Date(a.answeredAt).getTime())
    .slice(0, 30);

  let weightedSum = 0;
  let totalWeight = 0;
  recent.forEach((attempt, idx) => {
    // Exponential recency decay: index 0 has weight 1.0, older gently tapers
    const recency = Math.pow(0.92, idx);
    const sourceBoost = attempt.source === 'exam' ? 1.25 : attempt.source === 'diagnostic' ? 1.0 : 1.05;
    const w = recency * sourceBoost;
    weightedSum += (attempt.correct ? 1 : 0) * w;
    totalWeight += w;
  });

  return totalWeight > 0 ? (weightedSum / totalWeight) * 100 : 0;
}

export function calculateReadiness(
  state: StudyState,
  questions: Question[],
  lessons: Lesson[],
  allCards: FlashcardSeed[],
): ReadinessSummary {
  const domains = {} as Record<DomainId, DomainReadiness>;
  const now = Date.now();

  for (const domain of DOMAINS) {
    const domainQuestions = questions.filter((q) => q.domainId === domain.id);
    const domainAttempts = state.attempts.filter((a) => a.domainId === domain.id);
    const uniqueSeen = new Set(domainAttempts.map((a) => a.questionId)).size;
    const acc = weightedAccuracy(domainAttempts);

    // Card mastery: share of domain cards with at least 1 good rep and not lapsed right now
    const domainCards = allCards.filter((c) => c.domainId === domain.id);
    let masteredCards = 0;
    for (const card of domainCards) {
      const progress = state.flashcards[card.id];
      if (!progress) continue;
      if (progress.reps >= 2 && new Date(progress.dueAt).getTime() > now) {
        masteredCards += 1;
      } else if (progress.reps === 1) {
        masteredCards += 0.5;
      }
    }
    const cardMastery = domainCards.length > 0 ? (masteredCards / domainCards.length) * 100 : 0;

    // Lesson mastery
    const domainLessons = lessons.filter((l) => l.domainId === domain.id);
    const doneLessons = domainLessons.filter((l) => state.masteredLessonIds.includes(l.id)).length;
    const lessonMastery = domainLessons.length > 0 ? (doneLessons / domainLessons.length) * 100 : 0;

    // Confidence factor so answering 1 lucky question doesn't claim 100% domain readiness
    const confidence = Math.min(1, domainAttempts.length / Math.max(4, Math.min(8, domainQuestions.length * 0.7)));

    // Blend: 70% accuracy (scaled by confidence), 15% card mastery, 15% lesson mastery
    const effectiveAccuracy = acc * confidence;
    const readinessScore =
      domainAttempts.length === 0 && doneLessons === 0 && masteredCards === 0
        ? 0
        : Math.round(effectiveAccuracy * 0.7 + cardMastery * 0.15 + lessonMastery * 0.15);

    const riskWeight = domain.weight * (100 - readinessScore);

    let status: DomainReadiness['status'] = 'unstarted';
    if (domainAttempts.length === 0 && doneLessons === 0) {
      status = 'unstarted';
    } else if (readinessScore < 55) {
      status = 'gap';
    } else if (readinessScore < 76) {
      status = 'building';
    } else {
      status = 'strong';
    }

    domains[domain.id] = {
      domainId: domain.id,
      weight: domain.weight,
      accuracy: Math.round(acc),
      attemptCount: domainAttempts.length,
      uniqueSeen,
      totalQuestions: domainQuestions.length,
      cardMastery: Math.round(cardMastery),
      lessonMastery: Math.round(lessonMastery),
      readinessScore,
      riskWeight,
      status,
    };
  }

  const overallPercent = Math.round(
    DOMAINS.reduce((sum, d) => sum + domains[d.id].readinessScore * d.weight, 0),
  );
  const scaledScore = percentToScaledScore(overallPercent);

  let band: ReadinessSummary['band'] = 'Not started';
  if (state.attempts.length === 0 && state.masteredLessonIds.length === 0) {
    band = 'Not started';
  } else if (scaledScore < 620) {
    band = 'Building';
  } else if (scaledScore < EXAM_SPECS.recommendedBookScore) {
    band = 'Almost ready';
  } else {
    band = 'Exam ready';
  }

  const rankedRisks = Object.values(domains).sort((a, b) => b.riskWeight - a.riskWeight);

  // Subtopic risk map
  const subtopicBuckets = new Map<string, { domainId: DomainId; subtopic: string; correct: number; total: number }>();
  for (const a of state.attempts) {
    const key = `${a.domainId}::${a.subtopic}`;
    const bucket = subtopicBuckets.get(key) ?? {
      domainId: a.domainId,
      subtopic: a.subtopic,
      correct: 0,
      total: 0,
    };
    bucket.total += 1;
    if (a.correct) bucket.correct += 1;
    subtopicBuckets.set(key, bucket);
  }

  const weakSubtopics = Array.from(subtopicBuckets.values())
    .map((b) => {
      const domainWeight = DOMAINS.find((d) => d.id === b.domainId)?.weight ?? 0.25;
      const accuracy = Math.round((b.correct / b.total) * 100);
      return {
        domainId: b.domainId,
        subtopic: b.subtopic,
        accuracy,
        attempts: b.total,
        riskScore: Math.round(domainWeight * (100 - accuracy) * 10) / 10,
      };
    })
    .filter((s) => s.accuracy < 85)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 6);

  return {
    overallPercent,
    scaledScore,
    band,
    domains,
    rankedRisks,
    weakSubtopics,
    totalAttempts: state.attempts.length,
    hasSufficientData: state.attempts.length >= 8,
  };
}
