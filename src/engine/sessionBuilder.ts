import { DOMAIN_MAP } from '../data/domains';
import { getDueCards } from './sm2';
import type {
  DailySessionPlan,
  DomainId,
  FlashcardSeed,
  Lesson,
  Question,
  ReadinessSummary,
  StudyState,
} from '../types/study';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns a shallow copy of the question with its options in a freshly shuffled order.
 * Option IDs and correctIds stay intact, so grading and saved attempts remain accurate.
 */
export function shuffleQuestionOptions(question: Question): Question {
  return { ...question, options: shuffle(question.options) };
}

/**
 * Picks a smart adaptive ~20-minute session:
 * - Warm-up due flashcards (prioritizing missed questions & weakest domain)
 * - 1 unmastered micro-lesson from the highest-risk domain
 * - 10 weighted questions (60% focus domain, 25% secondary domain, 15% retention mix)
 */
export function buildDailySession(
  state: StudyState,
  readiness: ReadinessSummary,
  questions: Question[],
  lessons: Lesson[],
  allCards: FlashcardSeed[],
): DailySessionPlan {
  const [topRisk, secondRisk] = readiness.rankedRisks;
  const focusId: DomainId = topRisk?.domainId ?? 'd3';
  const secondaryId: DomainId = secondRisk?.domainId ?? 'd2';

  const focusDomain = DOMAIN_MAP[focusId];
  const secondaryDomain = DOMAIN_MAP[secondaryId];

  const quizCount =
    state.preferences.dailyMinutes === 15
      ? 7
      : state.preferences.dailyMinutes === 20
        ? 10
        : state.preferences.dailyMinutes === 30
          ? 14
          : 18;

  const cardCount = state.preferences.dailyMinutes >= 30 ? 8 : 5;

  // Due cards biased toward focus domain
  const due = getDueCards(allCards, state.flashcards);
  const focusDue = due.filter((c) => c.domainId === focusId);
  const otherDue = due.filter((c) => c.domainId !== focusId);
  const dueCards = [...focusDue, ...otherDue].slice(0, cardCount);

  // Micro-lesson: prefer unmastered in focus domain, else unmastered anywhere, else first in focus
  const lesson =
    lessons.find((l) => l.domainId === focusId && !state.masteredLessonIds.includes(l.id)) ??
    lessons.find((l) => !state.masteredLessonIds.includes(l.id)) ??
    lessons.find((l) => l.domainId === focusId) ??
    null;

  // Track last result per question so missed / unseen items surface first
  const lastOutcome = new Map<string, boolean>();
  for (const a of state.attempts) {
    lastOutcome.set(a.questionId, a.correct);
  }

  const prioritize = (pool: Question[]) => {
    const missed = shuffle(pool.filter((q) => lastOutcome.get(q.id) === false));
    const unseen = shuffle(pool.filter((q) => !lastOutcome.has(q.id)));
    const mastered = shuffle(pool.filter((q) => lastOutcome.get(q.id) === true));
    return [...missed, ...unseen, ...mastered];
  };

  const focusPool = prioritize(questions.filter((q) => q.domainId === focusId));
  const secondaryPool = prioritize(questions.filter((q) => q.domainId === secondaryId));
  const retentionPool = prioritize(
    questions.filter((q) => q.domainId !== focusId && q.domainId !== secondaryId),
  );

  const nFocus = Math.round(quizCount * 0.6);
  const nSecondary = Math.round(quizCount * 0.25);

  const picked: Question[] = [];
  const usedIds = new Set<string>();

  const take = (pool: Question[], count: number) => {
    for (const q of pool) {
      if (picked.length >= quizCount || count <= 0) break;
      if (usedIds.has(q.id)) continue;
      picked.push(q);
      usedIds.add(q.id);
      count -= 1;
    }
  };

  take(focusPool, nFocus);
  take(secondaryPool, nSecondary);
  take(retentionPool, quizCount - picked.length);
  take(prioritize(questions), quizCount - picked.length);

  const rationale =
    readiness.totalAttempts === 0
      ? `Starting with ${focusDomain.shortTitle} (${Math.round(focusDomain.weight * 100)}% of the CLF-C02 exam) to build your first baseline.`
      : `${focusDomain.shortTitle} carries ${Math.round(focusDomain.weight * 100)}% exam weight and currently sits at ${readiness.domains[focusId].readinessScore}% readiness — prioritizing it today.`;

  return {
    focusDomain,
    secondaryDomain,
    estimatedMinutes: state.preferences.dailyMinutes,
    dueCards,
    lesson,
    questions: picked.map(shuffleQuestionOptions),
    rationale,
  };
}

/**
 * Builds a balanced diagnostic quiz (default 12 questions, 3 per domain).
 */
export function buildDiagnosticQuestions(questions: Question[], perDomain = 3): Question[] {
  const domainIds: DomainId[] = ['d1', 'd2', 'd3', 'd4'];
  const picked: Question[] = [];
  for (const id of domainIds) {
    const pool = shuffle(questions.filter((q) => q.domainId === id));
    picked.push(...pool.slice(0, perDomain));
  }
  return picked.map(shuffleQuestionOptions);
}

/**
 * Builds a weighted mock exam sampling proportionally to CLF-C02 weights.
 * Uses up to available question bank count cleanly without duplicates.
 */
export function buildExamQuestions(
  questions: Question[],
  mode: 'full' | 'domain' | 'missed',
  options: { count?: number; domainId?: DomainId; missedIds?: string[]; examSet?: 1 | 2 } = {},
): Question[] {
  if (mode === 'domain' && options.domainId) {
    const pool = shuffle(questions.filter((q) => q.domainId === options.domainId));
    return pool.slice(0, options.count ?? pool.length).map(shuffleQuestionOptions);
  }
  if (mode === 'missed') {
    const set = new Set(options.missedIds ?? []);
    const pool = shuffle(questions.filter((q) => set.has(q.id)));
    return pool.slice(0, options.count ?? pool.length).map(shuffleQuestionOptions);
  }

  const sourcePool = options.examSet
    ? questions.filter((q) => q.examSet === options.examSet)
    : questions;

  // Full weighted exam: allocate proportionally to official weights (0.24, 0.30, 0.34, 0.12)
  const target = Math.min(options.count ?? 65, sourcePool.length);
  const weights: Array<[DomainId, number]> = [
    ['d1', 0.24],
    ['d2', 0.3],
    ['d3', 0.34],
    ['d4', 0.12],
  ];
  const picked: Question[] = [];
  const used = new Set<string>();

  for (const [id, w] of weights) {
    const quota = Math.round(target * w);
    const pool = shuffle(sourcePool.filter((q) => q.domainId === id));
    for (const q of pool.slice(0, quota)) {
      if (!used.has(q.id)) {
        picked.push(q);
        used.add(q.id);
      }
    }
  }
  // Fill any rounding remainder
  for (const q of shuffle(sourcePool)) {
    if (picked.length >= target) break;
    if (!used.has(q.id)) {
      picked.push(q);
      used.add(q.id);
    }
  }
  return shuffle(picked).map(shuffleQuestionOptions);
}
