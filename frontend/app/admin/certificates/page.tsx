"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminCertificatesPage() {
  return <AdminDataPage title="Certificates" eyebrow="Admin certificates" load={api.adminCertificates as unknown as () => Promise<Record<string, unknown>[]>} columns={[{ key: "id", label: "ID" }, { key: "certificate_uid", label: "Certificate" }, { key: "user_name_snapshot", label: "Learner" }, { key: "course_title_snapshot", label: "Course" }, { key: "is_revoked", label: "Revoked" }]} />;
}
