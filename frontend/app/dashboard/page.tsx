"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, Bell, Bot, BookOpen, FlaskConical, Lock, Map, PlayCircle, ShoppingBag } from "lucide-react";
import { DashboardStats } from "@/components/dashboard-stats";
import { LabProgressCard } from "@/components/labs/LabProgressCard";
import { ProgressCard } from "@/components/progress-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { Certificate, DashboardProgress, Lab, LabProgressSummary, Notification } from "@/types";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [progress, setProgress] = useState<DashboardProgress | null>(null);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [labProgress, setLabProgress] = useState<LabProgressSummary[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login?next=/dashboard");
  }, [authLoading, user, router]);

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const [progressData, certificateData, notificationData, labData, labProgressData] = await Promise.all([
          api.progress(),
          api.certificates(),
          api.notifications(),
          api.labs().catch(() => []),
          api.myLabProgress().catch(() => []),
        ]);
        setProgress(progressData);
        setCertificates(certificateData);
        setNotifications(notificationData);
        setLabs(labData);
        setLabProgress(labProgressData);
      } catch (error) {
        toast({ title: "Could not load dashboard", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user]);

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading dashboard...</section>;
  if (!user || !progress) return null;

  const recommended = progress.courses.find((course) => course.next_lesson_slug);
  const continueLab = labProgress.find((item) => item.status === "in_progress") ?? labProgress[0];
  const completedLabs = labProgress.filter((item) => item.status === "completed").length;
  const suggestedLab = labs.find((lab) => !labProgress.some((item) => item.lab_id === lab.id));

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_15%_0%,rgba(245,158,11,0.16),transparent_22rem),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 md:p-8">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Learner dashboard</p>
          <h1 className="mt-3 font-display text-4xl font-semibold">Welcome, {user.name}</h1>
          <p className="mt-2 text-muted-foreground">Your robotics build journey starts here. Track progress, continue lessons, and return to unlocked builds.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/courses">
            <BookOpen className="h-4 w-4" />
            Browse courses
          </Link>
        </Button>
      </div>
      </div>
      <div className="mt-8">
        <DashboardStats progress={progress} />
      </div>
      <section className="mt-8 rounded-lg border border-white/10 bg-card/60 p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <FlaskConical className="h-5 w-5" />
              <h2 className="font-display text-2xl font-semibold text-foreground">Interactive Labs</h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Completed: {completedLabs}/{labs.length || 4} Labs - In progress: {labProgress.filter((item) => item.status === "in_progress").length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {continueLab ? (
              <Button asChild>
                <Link href={`/labs/${continueLab.lab_slug}`}>Continue: {continueLab.lab_title}</Link>
              </Button>
            ) : suggestedLab ? (
              <Button asChild>
                <Link href={`/labs/${suggestedLab.slug}`}>Start: {suggestedLab.title}</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/dashboard/labs">View lab dashboard</Link>
            </Button>
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(labProgress.length ? labProgress.slice(0, 4) : labs.slice(0, 4)).map((item) =>
            "lab_slug" in item ? (
              <LabProgressCard key={item.lab_id} progress={item} />
            ) : (
              <LabProgressCard key={item.id} lab={item} />
            ),
          )}
        </div>
      </section>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="mb-4 font-display text-2xl font-semibold">Enrolled courses</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {progress.courses.length ? progress.courses.map((course) => (
              <ProgressCard
                key={course.course_id}
                title={course.course_title}
                progress={course.progress_percent}
                completed={course.completed_lessons}
                total={course.total_lessons}
                href={course.next_lesson_slug ? `/courses/${course.course_slug}/lessons/${course.next_lesson_slug}` : `/courses/${course.course_slug}`}
              />
            )) : (
              <Card className="lab-panel md:col-span-2">
                <CardContent className="p-6">
                  <BookOpen className="h-6 w-6 text-primary" />
                  <h3 className="mt-4 font-display text-xl font-semibold">No courses started yet</h3>
                  <p className="mt-2 text-sm text-muted-foreground">Begin with a free preview lesson and turn the roadmap into a build plan.</p>
                  <Button asChild className="mt-5"><Link href="/courses">Browse courses</Link></Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        <div className="grid gap-5">
          <Card className="recommended-card">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-primary">
                <PlayCircle className="h-5 w-5" />
                <h2 className="font-display text-xl font-semibold text-foreground">Continue learning</h2>
              </div>
              {recommended ? (
                <>
                  <p className="mt-3 text-sm text-muted-foreground">{recommended.course_title}</p>
                  <Button asChild className="mt-5">
                    <Link href={`/courses/${recommended.course_slug}/lessons/${recommended.next_lesson_slug}`}>Continue learning</Link>
                  </Button>
                </>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Complete a lesson to unlock a more precise recommendation.</p>
              )}
            </CardContent>
          </Card>
          <Card className="lab-panel">
            <CardContent className="p-5">
              <ShoppingBag className="h-6 w-6 text-primary" />
              <p className="mt-4 font-display text-xl font-semibold">Purchased courses</p>
              <p className="mt-2 text-sm text-muted-foreground">{progress.purchased_course_ids.length} unlocked build{progress.purchased_course_ids.length === 1 ? "" : "s"}.</p>
            </CardContent>
          </Card>
          {progress.purchased_course_ids.length === 0 ? (
            <Card className="border-primary/30 bg-primary/10">
              <CardContent className="p-5">
                <Lock className="h-6 w-6 text-primary" />
                <p className="mt-4 font-display text-xl font-semibold">Unlock the full robot arm build</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Get CAD files, servo code, kinematics notes, and premium integration lessons.</p>
                <Button asChild className="mt-5 w-full">
                  <Link href="/courses/build-2dof-robot-arm">Unlock Full Build</Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}
          <Card className="lab-panel">
            <CardContent className="p-5">
              <Map className="h-6 w-6 text-primary" />
              <p className="mt-4 font-display text-xl font-semibold">Learning roadmap</p>
              <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                {["Robotics basics", "Mechanical design", "Electronics", "Programming", "Kinematics", "Final integration"].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {item}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="lab-panel">
            <CardContent className="p-5">
              <Award className="h-6 w-6 text-primary" />
              <p className="mt-4 font-display text-xl font-semibold">Certificates</p>
              {certificates.length ? (
                <div className="mt-4 grid gap-2">
                  {certificates.slice(0, 3).map((certificate) => (
                    <Link key={certificate.id} href={`/verify-certificate/${certificate.certificate_uid}`} className="rounded-md border border-white/10 bg-white/[0.03] p-3 text-sm hover:border-primary/40">
                      {certificate.course_title_snapshot}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Complete the robot arm build to earn a verifiable certificate.</p>
              )}
            </CardContent>
          </Card>
          <Card className="lab-panel">
            <CardContent className="p-5">
              <Bell className="h-6 w-6 text-primary" />
              <p className="mt-4 font-display text-xl font-semibold">Notifications</p>
              <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                {notifications.length ? notifications.slice(0, 4).map((notification) => (
                  <p key={notification.id} className="rounded-md border border-white/10 bg-white/[0.03] p-3">{notification.title}</p>
                )) : <p>No notifications yet.</p>}
              </div>
            </CardContent>
          </Card>
          <Card className="border-sky-400/20 bg-sky-400/10">
            <CardContent className="p-5">
              <Bot className="h-6 w-6 text-sky-200" />
              <p className="mt-4 font-semibold text-sky-100">Ask RoboForge AI Tutor</p>
              <p className="mt-2 text-sm text-sky-100/70">Coming soon: AI-powered robotics doubt solver.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
