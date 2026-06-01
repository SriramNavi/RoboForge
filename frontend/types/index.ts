export type UserRole = "USER" | "ADMIN";

export type User = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  purchases_count?: number;
  completed_lessons?: number;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type Resource = {
  id: number;
  lesson_id: number | null;
  course_id: number;
  title: string;
  file_url: string;
  file_type: string;
  is_premium: boolean;
  is_locked: boolean;
};

export type LessonSummary = {
  id: number;
  module_id: number;
  course_id: number;
  title: string;
  slug: string;
  is_free_preview: boolean;
  estimated_minutes: number;
  order_index: number;
  is_locked: boolean;
  completed: boolean;
};

export type CourseModule = {
  id: number;
  course_id: number;
  title: string;
  description: string;
  order_index: number;
  lessons: LessonSummary[];
};

export type Course = {
  id: number;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  level: string;
  domain: string;
  price_inr: number;
  is_published: boolean;
  thumbnail_url: string | null;
  duration_text: string;
  modules_count: number;
  lessons_count: number;
  progress_percent: number;
  purchased: boolean;
};

export type CourseDetail = Course & {
  created_at: string;
  updated_at: string;
  modules: CourseModule[];
  resources: Resource[];
  what_you_will_build: string[];
  tools_required: string[];
  prerequisites: string[];
};

export type Lesson = {
  id: number;
  module_id: number;
  course_id: number;
  course_slug: string;
  title: string;
  slug: string;
  content: string;
  video_url: string | null;
  is_free_preview: boolean;
  order_index: number;
  estimated_minutes: number;
  completed: boolean;
  resources: Resource[];
  previous_lesson_slug: string | null;
  next_lesson_slug: string | null;
};

export type DashboardProgress = {
  courses: {
    course_id: number;
    course_slug: string;
    course_title: string;
    total_lessons: number;
    completed_lessons: number;
    progress_percent: number;
    next_lesson_slug: string | null;
  }[];
  completed_lessons: number;
  purchased_course_ids: number[];
};

export type AdminStats = {
  users: number;
  courses: number;
  purchases: number;
  revenue_inr: number;
  active_learners: number;
  published_courses?: number;
  pending_content?: number;
  certificates_issued?: number;
  pending_assignments?: number;
};

export type Enrollment = {
  id: number;
  user_id: number;
  course_id: number;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  enrolled_at: string;
  completed_at: string | null;
  progress_percentage: number;
};

export type CouponValidation = {
  valid: boolean;
  code: string | null;
  discount_inr: number;
  final_amount_inr: number;
  message: string;
};

export type QuizQuestion = {
  id: number;
  quiz_id: number;
  question_text: string;
  question_type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER";
  options: string[] | null;
  explanation?: string | null;
  points: number;
  order_index: number;
};

export type Quiz = {
  id: number;
  course_id: number;
  module_id: number | null;
  lesson_id: number | null;
  title: string;
  description: string;
  passing_score_percentage: number;
  max_attempts: number | null;
  is_required_for_certificate: boolean;
  created_at: string;
  questions: QuizQuestion[];
};

export type QuizAttempt = {
  id: number;
  quiz_id: number;
  user_id: number;
  score_percentage: number;
  passed: boolean;
  answers: Record<string, unknown>;
  submitted_at: string | null;
  explanations: Record<string, string>;
};

export type Assignment = {
  id: number;
  course_id: number;
  module_id: number | null;
  lesson_id: number | null;
  title: string;
  description: string;
  instructions: string;
  submission_type: "TEXT" | "LINK" | "FILE" | "MIXED";
  is_required_for_certificate: boolean;
  created_at: string;
};

export type AssignmentSubmission = {
  id: number;
  assignment_id: number;
  user_id: number;
  text_answer: string | null;
  link_url: string | null;
  file_url: string | null;
  status: "SUBMITTED" | "REVIEWED" | "APPROVED" | "REJECTED";
  admin_feedback: string | null;
  submitted_at: string;
  reviewed_at: string | null;
};

export type Certificate = {
  id: number;
  certificate_uid: string;
  user_id: number;
  course_id: number;
  user_name_snapshot: string;
  course_title_snapshot: string;
  issued_at: string;
  completion_percentage: number;
  certificate_pdf_url: string | null;
  verification_hash: string;
  is_revoked: boolean;
  revoked_reason: string | null;
  verification_url: string | null;
};

export type CertificateEligibility = {
  eligible: boolean;
  course_id: number;
  course_title: string;
  completion_percentage: number;
  completed_lessons: number;
  total_lessons: number;
  required_quizzes_passed: boolean;
  required_assignments_approved: boolean;
  certificate_enabled: boolean;
  reasons: string[];
};

export type Notification = {
  id: number;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "PAYMENT" | "CERTIFICATE" | "COURSE";
  is_read: boolean;
  created_at: string;
};

export type LabAccessLevel = "FREE" | "COURSE_LOCKED" | "PREMIUM";
export type LabDifficulty = "Beginner" | "Intermediate" | "Advanced";
export type LabProgressStatus = "not_started" | "in_progress" | "completed";

export type LabChallenge = {
  id: number;
  lab_id: number;
  title: string;
  description: string;
  success_criteria_json: Record<string, unknown>;
  order_index: number;
  completed: boolean;
};

export type Lab = {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  difficulty: LabDifficulty;
  access_level: LabAccessLevel;
  linked_course_id: number | null;
  linked_course_slug: string | null;
  linked_course_title: string | null;
  preview_duration_seconds: number;
  requires_course_unlock: boolean;
  allow_guest_preview: boolean;
  estimated_minutes: number;
  thumbnail_url: string | null;
  is_published: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
  is_locked: boolean;
  access_message: string | null;
  progress_percentage: number;
  progress_status: LabProgressStatus;
  challenges: LabChallenge[];
};

export type LabProgress = {
  id: number | null;
  user_id: number;
  lab_id: number;
  status: LabProgressStatus;
  progress_percentage: number;
  preview_seconds_used: number;
  preview_expired: boolean;
  last_state_json: Record<string, unknown> | null;
  completed_at: string | null;
  updated_at: string | null;
  completed_challenge_ids: number[];
};

export type LabProgressSummary = {
  lab_id: number;
  lab_slug: string;
  lab_title: string;
  category: string;
  access_level: LabAccessLevel;
  estimated_minutes: number;
  preview_duration_seconds: number;
  requires_course_unlock: boolean;
  allow_guest_preview: boolean;
  status: LabProgressStatus;
  progress_percentage: number;
  completed_at: string | null;
  updated_at: string | null;
};

export type LabAttempt = {
  id: number;
  user_id: number;
  lab_id: number;
  input_state_json: Record<string, unknown>;
  result_state_json: Record<string, unknown>;
  score: number | null;
  created_at: string;
};

export type LabSession = {
  lab_slug: string;
  has_full_access: boolean;
  can_preview: boolean;
  preview_duration_seconds: number;
  preview_seconds_used: number;
  preview_expired: boolean;
  last_state_json: Record<string, unknown> | null;
  access_message: string | null;
};
