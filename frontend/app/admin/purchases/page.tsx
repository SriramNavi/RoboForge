"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminPurchasesPage() {
  return <AdminDataPage title="Purchases" eyebrow="Admin revenue" load={api.purchases} columns={[{ key: "id", label: "ID" }, { key: "user_id", label: "User" }, { key: "course_id", label: "Course" }, { key: "amount_inr", label: "Amount" }, { key: "status", label: "Status" }]} />;
}
