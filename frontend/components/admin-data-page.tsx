"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminTable } from "@/components/admin-table";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";

type Row = Record<string, unknown>;

export function AdminDataPage({
  title,
  eyebrow,
  columns,
  load,
}: {
  title: string;
  eyebrow: string;
  columns: { key: string; label: string }[];
  load: () => Promise<Row[]>;
}) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) router.push("/dashboard");
  }, [authLoading, user, router]);

  useEffect(() => {
    async function fetchRows() {
      if (!user || user.role !== "ADMIN") return;
      try {
        setRows(await loadRef.current());
      } catch (error) {
        toast({ title: `Could not load ${title.toLowerCase()}`, description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void fetchRows();
  }, [title, user]);

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading {title.toLowerCase()}...</section>;
  if (!user || user.role !== "ADMIN") return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <AdminSidebar />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold">{title}</h1>
          <Card className="mt-8 lab-panel">
            <CardContent className="p-4">
              <AdminTable rows={rows} columns={columns as { key: keyof Row; label: string }[]} />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
