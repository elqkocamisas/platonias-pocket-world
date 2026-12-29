export type LearningProfile = {
  alias: string;
  createdAt: string;
  lastSeenAt: string;
};

export type StudySession = {
  id: string;
  documentId: string;
  documentName: string;
  materia: string;
  startedAt: string;
  endedAt: string | null;
};

export type StudyTurn = {
  id: string;
  sessionId: string;
  position: number;
  question: string;
  answer: string;
  sourceDocName: string | null;
  sourceQuote: string | null;
  sourceChunkIds: string[];
  conceptTags: string[];
  createdAt: string;
  synced: boolean;
};

export type ExamStatus =
  "collecting" | "generating" | "ready" | "in_progress" | "completed" | "failed";

export type ExamBatch = {
  id: string;
  sessionId: string;
  materia: string;
  status: ExamStatus;
  turnCount: number;
  createdAt: string;
  generatedAt: string | null;
  error: string | null;
};

export type ExamQuestion = {
  id: string;
  batchId: string;
  position: number;
  stem: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  sourceTurnId: string;
  conceptTag: string;
};

export type ExamAnswer = {
  questionId: string;
  chosenIndex: 0 | 1 | 2;
  isCorrect: boolean;
  timeMs: number;
};

export type ExamAttempt = {
  id: string;
  batchId: string;
  startedAt: string;
  finishedAt: string | null;
  score: number;
  total: number;
  answers: ExamAnswer[];
  synced: boolean;
};

export type ReviewReason = "failed" | "doubtful" | "manual";

export type ReviewItem = {
  id: string;
  questionId: string;
  batchId: string;
  reason: ReviewReason;
  nextReviewAt: string;
  box: number;
  createdAt: string;
  updatedAt: string;
  lastResult: "correct" | "incorrect" | null;
};

export type ConceptMastery = {
  conceptTag: string;
  attempts: number;
  correct: number;
  mastery: number;
  updatedAt: string;
};

export type TutorPlanItem = {
  conceptTag: string;
  mastery: number;
  material: string | null;
};

export type TutorSummary = {
  averageScore: number;
  totalExams: number;
  trend: number;
  trendLabel: "Subiendo" | "Estable" | "Bajando" | "Sin datos";
  strongConcepts: { conceptTag: string; mastery: number; attempts: number }[];
  weakConcepts: { conceptTag: string; mastery: number; attempts: number }[];
  reviewImprovement: number;
  consistencyDays: number;
  averageTimeMs: number;
  plan: TutorPlanItem[];
  nextReviewAt: string | null;
  level: { label: string; description: string; orientative: true };
  recentExams: { id: string; score: number; total: number; date: string }[];
  narrative: string;
};

export type TutorReport = {
  id: string;
  period: string;
  summary: TutorSummary;
  createdAt: string;
};

export type LearningState = {
  version: 1;
  profile: LearningProfile;
  sessions: StudySession[];
  turns: StudyTurn[];
  batches: ExamBatch[];
  questions: ExamQuestion[];
  attempts: ExamAttempt[];
  reviews: ReviewItem[];
  mastery: ConceptMastery[];
  reports: TutorReport[];
};
