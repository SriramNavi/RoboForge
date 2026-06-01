"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminUsersPage() {
  return <AdminDataPage title="Users" eyebrow="Admin users" load={api.users as () => Promise<Record<string, unknown>[]>} columns={[{ key: "id", label: "ID" }, { key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }]} />;
}
