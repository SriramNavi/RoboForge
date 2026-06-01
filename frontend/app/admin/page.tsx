"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, BookOpen, CheckCircle2, FileClock, IndianRupee, ShoppingCart, Users } from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminTable } from "@/components/admin-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import { currencyInr } from "@/lib/utils";
import type { AdminStats, User } from "@/types";

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [purchases, setPurchases] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) router.push("/dashboard");
  }, [authLoading, user, router]);

  useEffect(() => {
    async function load() {
      if (!user || user.role !== "ADMIN") return;
      try {
        const [statsData, usersData, purchasesData] = await Promise.all([api.adminStats(), api.users(), api.purchases()]);
        setStats(statsData);
        setUsers(usersData);
        setPurchases(purchasesData);
      } catch (error) {
        toast({ title: "Could not load admin data", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user]);

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading admin...</section>;
  if (!user || user.role !== "ADMIN") return null;

  const statCards = [
    { label: "Users", value: stats?.users ?? 0, icon: Users },
    { label: "Courses", value: stats?.courses ?? 0, icon: BookOpen },
    { label: "Purchases", value: stats?.purchases ?? 0, icon: ShoppingCart },
    { label: "Revenue", value: currencyInr(stats?.revenue_inr ?? 0), icon: IndianRupee },
    { label: "Published courses", value: stats?.published_courses ?? 0, icon: CheckCircle2 },
    { label: "Pending content", value: stats?.pending_content ?? 0, icon: FileClock },
    { label: "Certificates issued", value: stats?.certificates_issued ?? 0, icon: Award },
    { label: "Pending assignments", value: stats?.pending_assignments ?? 0, icon: FileClock },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <AdminSidebar />
        <div>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Admin dashboard</p>
              <h1 className="mt-3 font-display text-4xl font-semibold">RoboForge operations</h1>
            </div>
            <Button asChild>
              <Link href="/admin/courses">Manage courses</Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((stat) => (
              <Card key={stat.label} className="feature-card">
                <CardContent className="p-5">
                  <stat.icon className="h-5 w-5 text-primary" />
                  <p className="mt-4 text-2xl font-semibold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div id="users" className="mt-8 grid gap-8">
            <div>
              <h2 className="mb-4 font-display text-2xl font-semibold">Users</h2>
              <AdminTable rows={users as unknown as Record<string, unknown>[]} columns={[{ key: "id", label: "ID" }, { key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }]} />
            </div>
            <div>
              <h2 className="mb-4 font-display text-2xl font-semibold">Purchases</h2>
              <AdminTable rows={purchases} columns={[{ key: "id", label: "ID" }, { key: "user_id", label: "User" }, { key: "course_id", label: "Course" }, { key: "amount_inr", label: "Amount" }, { key: "status", label: "Status" }]} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
