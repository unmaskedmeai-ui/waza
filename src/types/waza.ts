export type Role = 'learner' | 'teacher' | 'admin' | 'super_admin';

export type Grade = 7 | 8 | 9;

export type SubjectId = 'mathematics' | 'pre_technical' | 'integrated_science';

export interface Subject {
  id: SubjectId;
  name: string;
  hasFullLessons: boolean;
  description: string;
  icon: string;
}

export type MasteryStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'assessment_pending'
  | 'mastered'
  | 'requires_revision'
  | 'repeating';

export type QuestionType = 'multiple_choice' | 'short_answer' | 'structured';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  subjectId: SubjectId;
  grade: Grade;
  strand: string;
  subStrand: string;
  conceptId: string;
  lessonId?: string;
  stem: string;
  questionType: QuestionType;
  options?: QuestionOption[];
  correctOptionId?: string;
  acceptedAnswers?: string[];
  explanation: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  status: 'draft' | 'needs_attention' | 'approved' | 'published';
  sourcePage?: number;
  sourceQuestionNumber?: string;
  /** Original source grouping keeps exercises, practice and assessments distinct. */
  sourceBlockType?: 'practice' | 'exercise' | 'assessment';
  /** Verbatim textbook figure specifications, rendered as explicitly schematic SVG previews. */
  figureDescriptions?: string[];
  /** Text-preserved source tables; never reconstructed into unsupported facts. */
  sourceTables?: string[];
  parts?: Array<{ label: string; text: string; answer?: string }>;
  sourceFlags?: string[];
}

export interface DiagramData {
  type:
    | 'number_line'
    | 'fraction_bar'
    | 'bar_chart'
    | 'pie_chart'
    | 'coordinate_grid'
    | 'angle'
    | 'triangle'
    | 'geometry_shape'
    | 'cuboid_3d'
    | 'probability_scale'
    | 'table'
    | 'circuit';
  title?: string;
  min?: number;
  max?: number;
  step?: number;
  highlight?: number[];
  numerator?: number;
  denominator?: number;
  comparisonNumerator?: number;
  comparisonDenominator?: number;
  categories?: string[];
  values?: number[];
  unit?: string;
  points?: { x: number; y: number; label?: string }[];
  angleDegrees?: number;
  angleType?: string;
  sides?: { a: number; b: number; c: number; labelA?: string; labelB?: string; labelC?: string };
  isRightAngled?: boolean;
  shapeType?: 'rectangle' | 'circle' | 'trapezium' | 'parallelogram';
  radius?: number;
  diameter?: number;
  width?: number;
  height?: number;
  length?: number;
  depth?: number;
  probabilityValue?: number;
  probabilityLabel?: string;
  formula?: string;
  tableHeaders?: string[];
  tableRows?: (string | number)[][];
  circuitComponents?: string[];
}

export interface LessonCard {
  id: string;
  title: string;
  type: 'explanation' | 'worked_example' | 'diagram' | 'check';
  content: string;
  diagram?: DiagramData;
  workedSteps?: string[];
  /** Curriculum-source traceability and review state for textbook material. */
  status?: 'draft' | 'needs_attention' | 'approved' | 'published';
  sourceFlags?: string[];
  figureDescriptions?: string[];
  sourceTables?: string[];
  checkQuestion?: {
    stem: string;
    options: string[];
    correctIndex: number;
    hint: string;
    explanation: string;
  };
}

export interface Lesson {
  id: string;
  conceptId: string;
  title: string;
  objectives: string[];
  introduction: string;
  cards: LessonCard[];
  sourcePageStart?: number;
  sourcePageEnd?: number;
  version: number;
  status: 'draft' | 'needs_attention' | 'approved' | 'published';
  teacherNotes?: string;
  updatedAt: string;
}

export interface Concept {
  id: string;
  unitId: string;
  subjectId: SubjectId;
  grade: Grade;
  strand: string;
  title: string;
  orderIndex: number;
  isActive: boolean;
  masteryThreshold: number; // defaults to the configured EE threshold
  description: string;
  /** Curriculum content loaded from Supabase; absent until the source is published. */
  workedExamples?: LessonCard[];
  assessmentItems?: Question[];
}

export interface Unit {
  id: string;
  sourceId?: string;
  subjectId: SubjectId;
  grade: Grade;
  strand: string;
  subStrand: string;
  title: string;
  orderIndex: number;
  status: 'draft' | 'needs_attention' | 'approved' | 'published';
  pageStart?: number;
  pageEnd?: number;
  concepts: Concept[];
}

export interface LearnerMasteryRecord {
  learnerId: string;
  conceptId: string;
  subjectId?: SubjectId;
  score: number; // 0 to 100
  status: MasteryStatus;
  attemptsCount: number;
  lastAttemptAt: string;
  weakPoints?: string[];
}

export interface LearnerAttempt {
  id: string;
  learnerId: string;
  questionId: string;
  submittedAnswer: string;
  isCorrect: boolean;
  score: number;
  feedback: string;
  misconception?: string;
  createdAt: string;
}

export interface HandwrittenSubmission {
  id: string;
  learnerId: string;
  learnerName: string;
  questionId: string;
  questionStem: string;
  imageUri: string;
  extractedWorking: string[];
  finalAnswerExtracted: string;
  isCorrect: boolean;
  errorClassification: 'none' | 'arithmetic_slip' | 'wrong_method' | 'sign_error' | 'unit_error';
  aiFeedback: string;
  teacherComment?: string;
  status: 'ai_marked' | 'teacher_reviewed';
  createdAt: string;
}

export interface Assessment {
  id: string;
  title: string;
  subjectId: SubjectId;
  grade: Grade;
  strand?: string;
  durationMinutes: number;
  questions: Question[];
  isTimed: boolean;
  allowHints: boolean;
  totalMarks: number;
  assignedClassId?: string;
  status: 'draft' | 'scheduled' | 'active' | 'completed';
}

export interface AssessmentResult {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  subjectId?: SubjectId;
  learnerId: string;
  learnerName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  timeSpentSeconds: number;
  completedAt: string;
  conceptScores: { conceptTitle: string; score: number; total: number }[];
  weakAreas: string[];
  remediationRecommended: boolean;
}


export interface Intervention {
  id: string;
  learnerId: string;
  learnerName: string;
  learnerGrade: Grade;
  conceptId: string;
  conceptTitle: string;
  subjectId: SubjectId;
  trigger: 'repeated_failures' | 'falling_scores' | 'low_mastery' | 'missed_lessons';
  severity: 'green' | 'amber' | 'red';
  status: 'raised' | 'assigned' | 'in_progress' | 'resolved' | 'dismissed';
  evidence: {
    attempts: number;
    accuracy: number;
    masteryScore: number;
    recentTrend: string;
  };
  recommendedActions: string[];
  teacherNotes?: string;
  assignedTeacherName?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface PlatformPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingInterval: 'weekly' | 'monthly';
  subjectAccess: 'mathematics_only' | 'all_subjects';
  learnerLimit?: number;
  teacherLimit?: number;
  entitlements: string[];
  isActive: boolean;
}

export interface School {
  id: string;
  name: string;
  code: string;
  county: string;
  planId: string;
  planName: string;
  billingStatus: 'active' | 'expiring_soon' | 'overdue';
  learnerCount: number;
  teacherCount: number;
  averageMastery: number;
  joinedDate: string;
  status?: 'active' | 'inactive';
  termRevenue?: number;
}


export interface SchoolClass {
  id: string;
  schoolId: string;
  grade: Grade;
  name: string; // e.g. "Grade 7 Alpha"
  teacherName: string;
  learnerCount: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entity: string;
  metadata: Record<string, any>;
}

export interface ContentSource {
  id: string;
  schoolId?: string;
  fileName: string;
  fileSizeMb: number;
  pageCount: number;
  subject: SubjectId;
  grade: Grade;
  status: 'uploaded' | 'extracted' | 'split' | 'generating' | 'ready_for_review' | 'published';
  createdAt: string;
  splitUnitsCount: number;
}

export interface EnrolledLearner {
  id: string;
  name: string;
  admissionNo: string;
  grade: Grade;
  stream: string;
  schoolName: string;
  guardianName?: string;
  guardianEmail?: string;
  guardianPhone?: string;
  streak: number;
  mastery: number;
  status: 'nominal' | 'amber' | 'red' | 'inactive';
  isDeactivated?: boolean;
  joinedDate: string;
  assignedSubjects: SubjectId[];
  assignedTeacherId?: string | null;
  assignedTeacherName?: string | null;
  activityStatus: 'active_now' | 'idle' | 'offline';
  lastActiveText: string;
  paymentStatus: 'paid' | 'unpaid' | 'pending';
  feePlan: string;
  paidDate?: string;
  amountPaid?: number;
  termAssessmentScore?: number;
  daysRemaining?: number;
  daysToAdd?: number;
  subscriptionExpiresAt?: string;
  /** Internal marker for extending access without changing profile fields from a partial directory row. */
  subscriptionExtensionOnly?: boolean;
}




export interface JuniorEliteStats {
  daysAttended: number;
  targetDays: number; // 96
  currentStreak: number;
  restDayChoice: string; // e.g. "Sunday"
  qualifyingRank: number; // e.g. 142 of 500
  isQualified: boolean;
}

export interface SubscriptionAuditLog {
  id: string;
  learnerId: string;
  learnerName: string;
  admissionNo: string;
  schoolName: string;
  adminName: string;
  adminRole: string;
  previousDays: number;
  newDays: number;
  deltaDays: number;
  feePlan: string;
  timestamp: string;
  reason?: string;
  mpesaReceiptNumber?: string;
  amount?: number;
  phoneNumber?: string;
}


export type BadgeCategory = 'concept_mastery' | 'streak' | 'improvement' | 'festival';


export interface Badge {
  id: string;
  name: string;
  category: BadgeCategory;
  description: string;
  criteria: string;
  iconName: string;
  rewardPoints: number;
  unlocked: boolean;
  unlockedAt?: string;
  currentProgress: number;
  targetProgress: number;
  encouragementVoiceText: string;
  strand?: string;
}

