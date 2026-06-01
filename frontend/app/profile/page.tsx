"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { DashboardProgress } from "@/types";

export default function ProfilePage() {
  const { user, loading, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [progress, setProgress] = useState<DashboardProgress | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/profile");
    if (user) setName(user.name);
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api.progress().then(setProgress).catch(() => setProgress(null));
  }, [user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api.updateProfile({ name });
      await refreshUser();
      toast({ title: "Profile updated" });
    } catch (error) {
      toast({ title: "Could not update profile", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  if (loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading profile...</section>;
  if (!user) return null;

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold">Profile</h1>
      <div className="mt-8 grid gap-5 md:grid-cols-[1fr_0.8fr]">
        <Card className="lab-panel">
          <CardContent className="p-6">
            <form onSubmit={submit} className="grid gap-4">
              <label className="text-sm text-muted-foreground">Name</label>
              <Input value={name} onChange={(event) => setName(event.target.value)} minLength={2} required />
              <label className="text-sm text-muted-foreground">Email</label>
              <Input value={user.email} disabled />
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save changes
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card className="lab-panel">
          <CardContent className="p-6">
            <p className="font-display text-xl font-semibold">Learning record</p>
            <div className="mt-5 grid gap-3 text-sm text-muted-foreground">
              <p>Role: {user.role}</p>
              <p>Purchased courses: {progress?.purchased_course_ids.length ?? 0}</p>
              <p>Completed lessons: {progress?.completed_lessons ?? 0}</p>
            </div>
            <Button className="mt-6 w-full" variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
