"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminAssignmentsPage() {
  return <AdminDataPage title="Assignments" eyebrow="Admin project reviews" load={api.adminAssignments as unknown as () => Promise<Record<string, unknown>[]>} columns={[{ key: "id", label: "ID" }, { key: "course_id", label: "Course" }, { key: "title", label: "Title" }, { key: "submission_type", label: "Type" }, { key: "is_required_for_certificate", label: "Required" }]} />;
}
