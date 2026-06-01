"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminQuizzesPage() {
  return <AdminDataPage title="Quizzes" eyebrow="Admin assessments" load={api.adminQuizzes as unknown as () => Promise<Record<string, unknown>[]>} columns={[{ key: "id", label: "ID" }, { key: "course_id", label: "Course" }, { key: "title", label: "Title" }, { key: "passing_score_percentage", label: "Passing" }, { key: "is_required_for_certificate", label: "Required" }]} />;
}
