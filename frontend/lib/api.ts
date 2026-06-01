import type {
  AdminStats,
  Assignment,
  AssignmentSubmission,
  AuthResponse,
  Certificate,
  CertificateEligibility,
  CouponValidation,
  Course,
  CourseDetail,
  DashboardProgress,
  Enrollment,
  Lab,
  LabAttempt,
  LabProgress,
  LabProgressSummary,
  LabSession,
  Lesson,
  Notification,
  Quiz,
  QuizAttempt,
  User,
} from "@/types";

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("roboforge_token");
}

export function setToken(token: string) {
  window.localStorage.setItem("roboforge_token", token);
}

export function clearToken() {
  window.localStorage.removeItem("roboforge_token");
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const detail = typeof payload?.detail === "string" ? payload.detail : payload?.detail?.message;
    throw new ApiError(response.status, detail || "Request failed", payload);
  }
  return payload as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    apiFetch<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    apiFetch<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => apiFetch<User>("/auth/me"),
  updateProfile: (payload: { name: string }) =>
    apiFetch<User>("/users/me", { method: "PATCH", body: JSON.stringify(payload) }),
  courses: (params = "") => apiFetch<Course[]>(`/courses${params}`),
  course: (slug: string) => apiFetch<CourseDetail>(`/courses/${slug}`),
  lesson: (slug: string, lessonSlug: string) => apiFetch<Lesson>(`/courses/${slug}/lessons/${lessonSlug}`),
  labs: (params = "") => apiFetch<Lab[]>(`/labs${params}`),
  getLabs: (params = "") => apiFetch<Lab[]>(`/labs${params}`),
  lab: (slug: string) => apiFetch<Lab>(`/labs/${slug}`),
  getLab: (slug: string) => apiFetch<Lab>(`/labs/${slug}`),
  labSession: (slug: string) => apiFetch<LabSession>(`/labs/${slug}/session`),
  startLabSession: (slug: string) => apiFetch<LabSession>(`/labs/${slug}/session/start`, { method: "POST" }),
  tickLabSession: (slug: string, payload: { preview_seconds_used: number; preview_expired?: boolean; last_state_json?: Record<string, unknown> | null }) =>
    apiFetch<LabSession>(`/labs/${slug}/session/tick`, { method: "POST", body: JSON.stringify(payload) }),
  endLabSession: (slug: string, payload: { preview_seconds_used: number; preview_expired?: boolean; last_state_json?: Record<string, unknown> | null }) =>
    apiFetch<LabSession>(`/labs/${slug}/session/end`, { method: "POST", body: JSON.stringify(payload) }),
  myLabProgress: () => apiFetch<LabProgressSummary[]>("/labs/me/progress"),
  getMyLabProgress: () => apiFetch<LabProgressSummary[]>("/labs/me/progress"),
  labProgress: (slug: string) => apiFetch<LabProgress>(`/labs/${slug}/progress`),
  getLabProgress: (slug: string) => apiFetch<LabProgress>(`/labs/${slug}/progress`),
  saveLabProgress: (
    slug: string,
    payload: {
      status?: "not_started" | "in_progress" | "completed";
      progress_percentage: number;
      last_state_json?: Record<string, unknown> | null;
      completed_challenge_ids?: number[];
    },
  ) => apiFetch<LabProgress>(`/labs/${slug}/progress`, { method: "POST", body: JSON.stringify(payload) }),
  completeLab: (slug: string) => apiFetch<LabProgress>(`/labs/${slug}/complete`, { method: "POST" }),
  createLabAttempt: (
    slug: string,
    payload: {
      input_state_json?: Record<string, unknown>;
      result_state_json?: Record<string, unknown>;
      score?: number | null;
    },
  ) => apiFetch<LabAttempt>(`/labs/${slug}/attempts`, { method: "POST", body: JSON.stringify(payload) }),
  progress: () => apiFetch<DashboardProgress>("/progress"),
  completeLesson: (lessonId: number) =>
    apiFetch(`/progress/lessons/${lessonId}/complete`, { method: "POST" }),
  createOrder: (courseId: number, couponCode?: string) =>
    apiFetch<{
      order_id: string;
      amount: number;
      currency: string;
      key_id: string;
      course_id: number;
      course_slug: string;
      course_title: string;
      original_amount_inr: number;
      discount_inr: number;
      final_amount_inr: number;
    }>("/payments/create-order", { method: "POST", body: JSON.stringify({ course_id: courseId, coupon_code: couponCode || undefined }) }),
  verifyPayment: (payload: {
    course_id: number;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => apiFetch<{ success: boolean; course_slug: string; message: string }>("/payments/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
  adminStats: () => apiFetch<AdminStats>("/admin/stats"),
  adminCourses: () => apiFetch<CourseDetail[]>("/admin/courses"),
  adminLabs: () => apiFetch<Lab[]>("/admin/labs"),
  createLab: (payload: Partial<Lab>) =>
    apiFetch<Lab>("/admin/labs", { method: "POST", body: JSON.stringify(payload) }),
  updateLab: (labId: number, payload: Partial<Lab>) =>
    apiFetch<Lab>(`/admin/labs/${labId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteLab: (labId: number) =>
    apiFetch<{ deleted: boolean }>(`/admin/labs/${labId}`, { method: "DELETE" }),
  createLabChallenge: (labId: number, payload: { title: string; description: string; success_criteria_json?: Record<string, unknown>; order_index?: number }) =>
    apiFetch(`/admin/labs/${labId}/challenges`, { method: "POST", body: JSON.stringify(payload) }),
  updateLabChallenge: (challengeId: number, payload: Record<string, unknown>) =>
    apiFetch(`/admin/lab-challenges/${challengeId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteLabChallenge: (challengeId: number) =>
    apiFetch<{ deleted: boolean }>(`/admin/lab-challenges/${challengeId}`, { method: "DELETE" }),
  createCourse: (payload: Partial<CourseDetail>) =>
    apiFetch<CourseDetail>("/admin/courses", { method: "POST", body: JSON.stringify(payload) }),
  updateCourse: (courseId: number, payload: Partial<CourseDetail>) =>
    apiFetch<CourseDetail>(`/admin/courses/${courseId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteCourse: (courseId: number) =>
    apiFetch<{ deleted: boolean }>(`/admin/courses/${courseId}`, { method: "DELETE" }),
  createModule: (courseId: number, payload: { title: string; description: string; order_index: number }) =>
    apiFetch(`/admin/courses/${courseId}/modules`, { method: "POST", body: JSON.stringify(payload) }),
  createLesson: (moduleId: number, payload: Record<string, unknown>) =>
    apiFetch(`/admin/modules/${moduleId}/lessons`, { method: "POST", body: JSON.stringify(payload) }),
  createResource: (payload: Record<string, unknown>) =>
    apiFetch("/admin/resources", { method: "POST", body: JSON.stringify(payload) }),
  users: () => apiFetch<User[]>("/admin/users"),
  purchases: () => apiFetch<Record<string, unknown>[]>("/admin/purchases"),
  enrollFree: (courseId: number) => apiFetch<Enrollment>(`/courses/${courseId}/enroll-free`, { method: "POST" }),
  enrollments: () => apiFetch<Enrollment[]>("/enrollments/me"),
  validateCoupon: (payload: { course_id: number; code: string }) =>
    apiFetch<CouponValidation>("/coupons/validate", { method: "POST", body: JSON.stringify(payload) }),
  courseQuizzes: (courseId: number) => apiFetch<Quiz[]>(`/courses/${courseId}/quizzes`),
  quiz: (quizId: number) => apiFetch<Quiz>(`/quizzes/${quizId}`),
  submitQuiz: (quizId: number, answers: Record<string, unknown>) =>
    apiFetch<QuizAttempt>(`/quizzes/${quizId}/submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  quizAttempts: (quizId: number) => apiFetch<QuizAttempt[]>(`/quizzes/${quizId}/attempts/me`),
  assignment: (assignmentId: number) => apiFetch<Assignment>(`/assignments/${assignmentId}`),
  courseAssignments: (courseId: number) => apiFetch<Assignment[]>(`/courses/${courseId}/assignments`),
  submitAssignment: (assignmentId: number, payload: { text_answer?: string; link_url?: string; file_url?: string }) =>
    apiFetch<AssignmentSubmission>(`/assignments/${assignmentId}/submit`, { method: "POST", body: JSON.stringify(payload) }),
  assignmentSubmissions: () => apiFetch<AssignmentSubmission[]>("/assignments/my-submissions"),
  certificates: () => apiFetch<Certificate[]>("/certificates/me"),
  certificateEligibility: (courseId: number) => apiFetch<CertificateEligibility>(`/certificates/eligibility/${courseId}`),
  generateCertificate: (courseId: number) => apiFetch<Certificate>(`/certificates/generate/${courseId}`, { method: "POST" }),
  verifyCertificate: (certificateUid: string) => apiFetch<Certificate>(`/certificates/verify/${certificateUid}`),
  notifications: () => apiFetch<Notification[]>("/notifications"),
  readNotification: (id: number) => apiFetch<Notification>(`/notifications/${id}/read`, { method: "POST" }),
  adminCoupons: () => apiFetch<Record<string, unknown>[]>("/admin/coupons"),
  createCoupon: (payload: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/admin/coupons", { method: "POST", body: JSON.stringify(payload) }),
  adminCertificates: () => apiFetch<Certificate[]>("/admin/certificates"),
  adminWaitlist: () => apiFetch<Record<string, unknown>[]>("/admin/waitlist"),
  adminQuizzes: () => apiFetch<Quiz[]>("/admin/quizzes"),
  createQuiz: (payload: Record<string, unknown>) =>
    apiFetch<Quiz>("/admin/quizzes", { method: "POST", body: JSON.stringify(payload) }),
  adminAssignments: () => apiFetch<Assignment[]>("/admin/assignments"),
  createAssignment: (payload: Record<string, unknown>) =>
    apiFetch<Assignment>("/admin/assignments", { method: "POST", body: JSON.stringify(payload) }),
  adminAssignmentSubmissions: () => apiFetch<AssignmentSubmission[]>("/admin/assignment-submissions"),
  reviewAssignmentSubmission: (submissionId: number, payload: { status: string; admin_feedback?: string }) =>
    apiFetch<AssignmentSubmission>(`/admin/assignment-submissions/${submissionId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  joinWaitlist: (payload: { email: string; source?: string }) =>
    apiFetch<{ id: number; email: string; source: string; created_at: string }>("/waitlist", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
