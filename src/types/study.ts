export type DomainId = 'd1' | 'd2' | 'd3' | 'd4';

export interface DomainInfo {
  id: DomainId;
  code: string;
  title: string;
  shortTitle: string;
  weight: number; // Official CLF-C02 percentage weight (0..1)
  examItemsTarget: number; // Approximate count out of 65
  color: string;
  description: string;
  subtopics: string[];
}

export interface QuestionOption {
  id: string;
  text: string;
  whyWrong?: string;
}

export interface Question {
  id: string;
  examSet?: 1 | 2;
  domainId: DomainId;
  subtopic: string;
  difficulty: 'foundational' | 'intermediate' | 'exam';
  multiSelect?: boolean;
  selectCount?: number;
  prompt: string;
  options: QuestionOption[];
  correctIds: string[];
  explanation: string;
  services: string[];
  examTip?: string;
}

export interface LessonComparisonRow {
  feature: string;
  values: string[];
}

export interface LessonComparison {
  title: string;
  headers: string[];
  rows: LessonComparisonRow[];
}

export interface Lesson {
  id: string;
  domainId: DomainId;
  subtopic: string;
  readMinutes: number;
  title: string;
  summary: string;
  keyPoints: string[];
  examTraps: string[];
  comparison?: LessonComparison;
  quickCheckIds: string[];
}

export interface FlashcardSeed {
  id: string;
  domainId: DomainId;
  subtopic: string;
  service?: string;
  front: string;
  back: string;
  source?: 'core' | 'missed';
  questionId?: string;
}

export interface FlashcardProgress {
  id: string;
  reps: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  dueAt: string; // ISO string
  lastReviewedAt?: string;
  bookmarked?: boolean;
}

export interface QuestionAttempt {
  questionId: string;
  domainId: DomainId;
  subtopic: string;
  selectedIds: string[];
  correct: boolean;
  confidence?: 'sure' | 'guess';
  answeredAt: string;
  source: 'diagnostic' | 'session' | 'quiz' | 'exam' | 'lesson';
}

export interface ExamAttempt {
  id: string;
  mode: 'full' | 'domain' | 'missed';
  domainFilter?: DomainId;
  title: string;
  questionIds: string[];
  answers: Record<string, string[]>;
  confidenceMap?: Record<string, 'sure' | 'guess'>;
  flaggedIds: string[];
  totalQuestions: number;
  correctCount: number;
  percentScore: number;
  scaledScore: number; // 100..1000
  passed: boolean;
  durationSeconds: number;
  completedAt: string;
  domainBreakdown: Record<DomainId, { correct: number; total: number }>;
}

export interface DailySessionRecord {
  date: string; // YYYY-MM-DD
  minutesCompleted: number;
  questionsAnswered: number;
  correctCount: number;
  cardsReviewed: number;
  focusDomainId: DomainId;
  completedAt: string;
}

export interface UserPreferences {
  examDate: string | null; // YYYY-MM-DD
  dailyMinutes: 15 | 20 | 30 | 45;
  theme: 'dark' | 'light';
  onboardingComplete: boolean;
  diagnosticComplete: boolean;
  learnerName: string;
  aiProvider?: 'gemini' | 'openai';
  aiApiKeyPlaceholder?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseSyncId?: string;
  lastSyncedAt?: string;
}

export interface StudyState {
  version: number;
  preferences: UserPreferences;
  attempts: QuestionAttempt[];
  flashcards: Record<string, FlashcardProgress>;
  customCards: FlashcardSeed[];
  masteredLessonIds: string[];
  examHistory: ExamAttempt[];
  dailySessions: DailySessionRecord[];
  streakDays: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  weeklyMinutes: Record<string, number>; // YYYY-MM-DD -> minutes
}

export interface DomainReadiness {
  domainId: DomainId;
  weight: number;
  accuracy: number; // 0..100
  attemptCount: number;
  uniqueSeen: number;
  totalQuestions: number;
  cardMastery: number; // 0..100
  lessonMastery: number; // 0..100
  readinessScore: number; // 0..100
  riskWeight: number; // domain weight * gap (higher = top priority)
  status: 'unstarted' | 'gap' | 'building' | 'strong';
}

export interface ReadinessSummary {
  overallPercent: number; // 0..100
  scaledScore: number; // 100..1000
  band: 'Not started' | 'Building' | 'Almost ready' | 'Exam ready';
  domains: Record<DomainId, DomainReadiness>;
  rankedRisks: DomainReadiness[];
  weakSubtopics: Array<{
    domainId: DomainId;
    subtopic: string;
    accuracy: number;
    attempts: number;
    riskScore: number;
  }>;
  totalAttempts: number;
  hasSufficientData: boolean;
}

export type SM2Grade = 'again' | 'hard' | 'good' | 'easy';

export interface DailySessionPlan {
  focusDomain: DomainInfo;
  secondaryDomain: DomainInfo;
  estimatedMinutes: number;
  dueCards: FlashcardSeed[];
  lesson: Lesson | null;
  questions: Question[];
  rationale: string;
}
