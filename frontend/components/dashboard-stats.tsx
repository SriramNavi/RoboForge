"use client";

import { BookOpen, CheckCircle2, Flame, ShoppingBag } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardProgress } from "@/types";

export function DashboardStats({ progress }: { progress: DashboardProgress }) {
  const data = progress.courses.map((course) => ({ name: course.course_title.replace("Build a ", ""), progress: course.progress_percent }));
  const stats = [
    { label: "Active courses", value: progress.courses.length, icon: BookOpen },
    { label: "Completed lessons", value: progress.completed_lessons, icon: CheckCircle2 },
    { label: "Purchased courses", value: progress.purchased_course_ids.length, icon: ShoppingBag },
    { label: "Learning streak", value: "0 days", icon: Flame },
  ];
  const totalLessons = progress.courses.reduce((sum, course) => sum + course.total_lessons, 0);
  const overallProgress = totalLessons > 0 ? Math.round((progress.completed_lessons / totalLessons) * 100) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[0.75fr_1fr_1.1fr]">
      <Card className="recommended-card">
        <CardContent className="flex h-full flex-col items-center justify-center p-5 text-center">
          <div
            className="grid h-32 w-32 place-items-center rounded-full"
            style={{ background: `conic-gradient(#f59e0b ${overallProgress * 3.6}deg, rgba(255,255,255,0.08) 0deg)` }}
          >
            <div className="grid h-24 w-24 place-items-center rounded-full bg-background">
              <span className="font-display text-3xl font-semibold">{overallProgress}%</span>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Overall build progress</p>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map((stat) => (
          <Card key={stat.label} className="lab-panel">
            <CardContent className="p-5">
              <stat.icon className="h-5 w-5 text-primary" />
              <p className="mt-4 text-2xl font-semibold">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="lab-panel">
        <CardContent className="h-64 p-5">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.55)" tick={{ fontSize: 12 }} />
              <YAxis stroke="rgba(255,255,255,0.55)" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" }} />
              <Bar dataKey="progress" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
