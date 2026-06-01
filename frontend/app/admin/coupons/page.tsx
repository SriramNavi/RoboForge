"use client";

import { AdminDataPage } from "@/components/admin-data-page";
import { api } from "@/lib/api";

export default function AdminCouponsPage() {
  return <AdminDataPage title="Coupons" eyebrow="Admin offers" load={api.adminCoupons} columns={[{ key: "id", label: "ID" }, { key: "code", label: "Code" }, { key: "discount_type", label: "Type" }, { key: "discount_value", label: "Value" }, { key: "used_count", label: "Uses" }, { key: "is_active", label: "Active" }]} />;
}
