"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, FileText, FlaskConical, MonitorPlay, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LessonContent } from "@/components/lesson-content";
import { LessonSidebar } from "@/components/lesson-sidebar";
import { LockedContent } from "@/components/locked-content";
import { ResourceDownloadCard } from "@/components/resource-download-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { Assignment, CourseDetail, Lesson, Quiz, QuizAttempt } from "@/types";

export default function LessonPage() {
  const params = useParams<{ slug: string; lessonSlug: string }>();
  const router = useRouter();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [locked, setLocked] = useState(false);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizResult, setQuizResult] = useState<QuizAttempt | null>(null);
  const [assignmentText, setAssignmentText] = useState("");
  const [assignmentLink, setAssignmentLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLocked(false);
      try {
        const courseData = await api.course(params.slug);
        setCourse(courseData);
        setLesson(await api.lesson(params.slug, params.lessonSlug));
        const [quizData, assignmentData] = await Promise.all([
          api.courseQuizzes(courseData.id).catch(() => []),
          api.courseAssignments(courseData.id).catch(() => []),
        ]);
        setQuizzes(quizData);
        setAssignments(assignmentData);
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          setLocked(true);
          try {
            setCourse(await api.course(params.slug));
          } catch {
            setCourse(null);
          }
        } else {
          toast({ title: "Could not load lesson", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [params.slug, params.lessonSlug]);

  async function markComplete() {
    if (!lesson) return;
    setMarking(true);
    try {
      await api.completeLesson(lesson.id);
      toast({ title: "Lesson marked complete" });
      setLesson({ ...lesson, completed: true });
    } catch (error) {
      toast({ title: "Could not mark complete", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    } finally {
      setMarking(false);
    }
  }

  async function submitFirstQuiz(quiz: Quiz) {
    const answers = Object.fromEntries(
      quiz.questions.map((question) => [String(question.id), question.options?.[0] ?? ""])
    );
    try {
      const result = await api.submitQuiz(quiz.id, answers);
      setQuizResult(result);
      toast({ title: result.passed ? "Quiz passed" : "Quiz submitted", description: `Score: ${result.score_percentage}%` });
    } catch (error) {
      toast({ title: "Could not submit quiz", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function submitFirstAssignment(assignment: Assignment) {
    try {
      await api.submitAssignment(assignment.id, { text_answer: assignmentText, link_url: assignmentLink || undefined });
      toast({ title: "Assignment submitted", description: "Your project work is ready for admin review." });
      setAssignmentText("");
      setAssignmentLink("");
    } catch (error) {
      toast({ title: "Could not submit assignment", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  if (loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading lesson...</section>;
  if (locked && course) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <LessonSidebar course={course} activeLessonSlug={params.lessonSlug} />
          <LockedContent course={course} />
        </div>
      </section>
    );
  }
  if (!course || !lesson) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Lesson not found.</section>;
  const labCallouts = labsForLesson(lesson.title);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <LessonSidebar course={course} activeLessonSlug={lesson.slug} />
        <article>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card/60 p-3">
            <Button variant="outline" onClick={() => router.push(`/courses/${course.slug}`)}>
              <ArrowLeft className="h-4 w-4" />
              Course
            </Button>
            <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Professional lesson workspace
            </div>
            <Button onClick={markComplete} disabled={marking || lesson.completed}>
              <CheckCircle2 className="h-4 w-4" />
              {lesson.completed ? "Completed" : marking ? "Saving..." : "Mark as complete"}
            </Button>
          </div>
          <Card className="mb-8 overflow-hidden border-sky-400/20 bg-black/50 shadow-[0_0_34px_rgba(56,189,248,0.08)]">
            <CardContent className="moving-grid flex aspect-video items-center justify-center p-0">
              <div className="relative z-10 text-center">
                <MonitorPlay className="mx-auto h-12 w-12 text-primary" />
                <p className="mt-3 font-semibold">Video lesson placeholder</p>
                <p className="mt-1 text-sm text-muted-foreground">{lesson.video_url || "Instructor video can be connected here."}</p>
                <div className="mt-4 flex justify-center gap-2">
                  <Badge variant={lesson.is_free_preview ? "blue" : "outline"}>{lesson.is_free_preview ? "Free preview" : "Premium lesson"}</Badge>
                  <Badge>{lesson.estimated_minutes} min</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
          <LessonContent content={lesson.content} />
          {labCallouts.length ? (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {labCallouts.map((lab) => (
                <Card key={lab.slug} className="border-primary/30 bg-primary/10">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 text-primary">
                      <FlaskConical className="h-5 w-5" />
                      <h2 className="font-display text-xl font-semibold text-foreground">Try this concept in the browser lab</h2>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{lab.copy}</p>
                    <Button asChild className="mt-5">
                      <Link href={`/labs/${lab.slug}`}>Open {lab.title}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
          {quizzes.length ? (
            <Card className="mt-10 border-sky-400/20 bg-sky-400/10">
              <CardContent className="p-5">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-sky-200" />
                  <h2 className="font-display text-2xl font-semibold">Course quiz</h2>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{quizzes[0].description}</p>
                <div className="mt-4 grid gap-3">
                  {quizzes[0].questions.slice(0, 3).map((question) => (
                    <div key={question.id} className="rounded-md border border-white/10 bg-black/20 p-3">
                      <p className="text-sm font-medium">{question.question_text}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Options: {question.options?.join(", ")}</p>
                    </div>
                  ))}
                </div>
                {quizResult ? <p className="mt-4 text-sm text-sky-100">Last score: {quizResult.score_percentage}% - {quizResult.passed ? "Passed" : "Try again"}</p> : null}
                <Button className="mt-5" onClick={() => submitFirstQuiz(quizzes[0])}>Submit sample answers</Button>
              </CardContent>
            </Card>
          ) : null}
          {assignments.length ? (
            <Card className="mt-6 lab-panel">
              <CardContent className="p-5">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <h2 className="font-display text-2xl font-semibold">Project assignment</h2>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{assignments[0].instructions}</p>
                <div className="mt-4 grid gap-3">
                  <Textarea placeholder="Explain your robot arm build plan..." value={assignmentText} onChange={(event) => setAssignmentText(event.target.value)} />
                  <Input placeholder="Optional project link" value={assignmentLink} onChange={(event) => setAssignmentLink(event.target.value)} />
                  <Button onClick={() => submitFirstAssignment(assignments[0])}>Submit assignment</Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
          <div className="mt-10">
            <h2 className="font-display text-2xl font-semibold">Resources</h2>
            <div className="mt-4 grid gap-3">
              {lesson.resources.length ? lesson.resources.map((resource) => <ResourceDownloadCard key={resource.id} resource={resource} />) : <p className="text-muted-foreground">No lesson-specific resources yet.</p>}
            </div>
          </div>
          <div className="mt-10 flex justify-between gap-3">
            {lesson.previous_lesson_slug ? (
              <Button asChild variant="outline">
                <Link href={`/courses/${course.slug}/lessons/${lesson.previous_lesson_slug}`}>
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Link>
              </Button>
            ) : <span />}
            {lesson.next_lesson_slug ? (
              <Button asChild>
                <Link href={`/courses/${course.slug}/lessons/${lesson.next_lesson_slug}`}>
                  Next
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  );
}

function labsForLesson(title: string) {
  const key = title.toLowerCase();
  const callouts: { title: string; slug: string; copy: string }[] = [];
  if (key.includes("inverse kinematics") || key.includes("target coordinates")) {
    callouts.push({
      title: "IK Playground",
      slug: "inverse-kinematics-playground",
      copy: "Move the target and watch q1/q2 update as the arm solves inverse kinematics.",
    });
  }
  if (key.includes("forward kinematics") || key.includes("kinematics")) {
    callouts.push({
      title: "Trajectory Tracking Lab",
      slug: "trajectory-tracking",
      copy: "Track a lemniscate trajectory with a constrained 2-DOF arm.",
    });
  }
  if (key.includes("servo") || key.includes("control")) {
    callouts.push({
      title: "PID Controller Tuning Lab",
      slug: "pid-controller-tuning",
      copy: "Tune PID gains and observe overshoot, settling time, and stability.",
    });
  }
  if (key.includes("robot") && key.includes("move")) {
    callouts.push({
      title: "Differential Drive Robot Lab",
      slug: "differential-drive-robot",
      copy: "Change wheel speeds and understand differential drive motion.",
    });
  }
  return callouts.slice(0, 2);
}
