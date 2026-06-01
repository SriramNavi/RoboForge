"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminResourcesPage() {
  async function loadResources() {
    const courses = await api.adminCourses();
    return courses.flatMap((course) => course.resources.map((resource) => ({ ...resource, course_title: course.title })));
  }
  return <AdminDataPage title="Resources" eyebrow="Admin files" load={loadResources} columns={[{ key: "id", label: "ID" }, { key: "course_title", label: "Course" }, { key: "title", label: "Title" }, { key: "file_type", label: "Type" }, { key: "is_premium", label: "Premium" }]} />;
}
