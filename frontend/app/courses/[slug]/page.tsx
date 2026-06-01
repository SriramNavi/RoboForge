"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2, Clock, Download, FlaskConical, ShieldCheck, Sparkles, Target, Users, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CourseCurriculum } from "@/components/course-curriculum";
import { LabAccessBadge } from "@/components/labs/LabAccessBadge";
import { PaymentButton } from "@/components/payment-button";
import { ResourceDownloadCard } from "@/components/resource-download-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";
import { currencyInr } from "@/lib/utils";
import type { CertificateEligibility, CourseDetail, Lab } from "@/types";

const skillsLearned = ["Robot arm geometry", "Servo motion control", "Power and wiring discipline", "Python command flow", "Forward and inverse kinematics", "Build debugging"];
const whoFor = ["Students starting robotics", "Makers building first manipulators", "Engineers refreshing practical fundamentals", "Anyone tired of theory-only robotics content"];
const courseFaq = [
  ["Can I start without hardware?", "Yes. Begin with the free preview lessons and simulation-first concepts before you assemble hardware."],
  ["What do I unlock after payment?", "Full premium lessons, CAD and code resources, kinematics notes, wiring workflow, and integration guidance for this course."],
  ["Is access unlocked from the frontend?", "No. Course access is unlocked only after backend Razorpay signature verification succeeds."],
];

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [relatedLabs, setRelatedLabs] = useState<Lab[]>([]);
  const [eligibility, setEligibility] = useState<CertificateEligibility | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const courseData = await api.course(params.slug);
        setCourse(courseData);
        const labs = await api.labs().catch(() => []);
        setRelatedLabs(labs.filter((lab) => lab.linked_course_id === courseData.id || ["inverse-kinematics-playground", "trajectory-tracking"].includes(lab.slug)));
      } catch (error) {
        toast({ title: "Could not load course", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [params.slug]);

  useEffect(() => {
    async function loadEligibility() {
      if (!user || !course) return;
      try {
        setEligibility(await api.certificateEligibility(course.id));
      } catch {
        setEligibility(null);
      }
    }
    void loadEligibility();
  }, [course, user]);

  async function generateCertificate() {
    if (!course) return;
    try {
      const certificate = await api.generateCertificate(course.id);
      toast({ title: "Certificate ready", description: certificate.certificate_uid });
    } catch (error) {
      toast({ title: "Certificate not ready", description: error instanceof Error ? error.message : "Finish the eligibility checklist.", variant: "error" });
    }
  }

  const firstLesson = useMemo(() => course?.modules.flatMap((module) => module.lessons)[0], [course]);
  const previewCount = useMemo(() => course?.modules.flatMap((module) => module.lessons).filter((lesson) => lesson.is_free_preview).length ?? 0, [course]);

  if (loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading course...</section>;
  if (!course) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Course not found.</section>;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_20%_0%,rgba(245,158,11,0.18),transparent_22rem),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 shadow-[0_0_44px_rgba(0,0,0,0.28)] sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge variant="blue">{course.level}</Badge>
              <Badge variant="outline">{course.domain}</Badge>
              <Badge>{course.price_inr ? currencyInr(course.price_inr) : "Free"}</Badge>
              <Badge variant="outline">{previewCount} free previews</Badge>
            </div>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-normal text-balance">{course.title}</h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">{course.description}</p>
            <p className="mt-5 max-w-3xl text-base font-medium leading-7 text-foreground/90">
              Build the complete robot arm using provided CAD files, wiring notes, servo code, and practical kinematics explanations.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {course.purchased ? (
                <Button asChild>
                  <Link href={`/courses/${course.slug}/lessons/${firstLesson?.slug ?? ""}`}>
                    Continue Course
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <PaymentButton course={course} />
              )}
              <Button asChild variant="outline">
                <Link href={`/courses/${course.slug}/lessons/${firstLesson?.slug ?? ""}`}>Start Preview</Link>
              </Button>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Info icon={Clock} label="Duration" value={course.duration_text} />
            <Info icon={CheckCircle2} label="Lessons" value={`${course.lessons_count} lessons`} />
            <Info icon={ShieldCheck} label="Access" value={course.purchased ? "Unlocked" : "Free previews"} />
          </div>

          <SectionCard title="What you'll build" eyebrow="Outcome">
            <div className="grid gap-3 md:grid-cols-2">
              {course.what_you_will_build.map((item) => (
                <Outcome key={item} icon={Target} text={item} />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Curriculum" eyebrow="Build path">
            <CourseCurriculum course={course} />
          </SectionCard>

          <SectionCard title="Related Labs" eyebrow="Try this concept">
            <div className="grid gap-4 md:grid-cols-2">
              {relatedLabs.map((lab) => (
                <Card key={lab.id} className={lab.is_locked ? "recommended-card" : "lab-panel"}>
                  <CardContent className="p-5">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 font-display text-xl font-semibold">{lab.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{lab.short_description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <LabAccessBadge lab={lab} userLoggedIn={Boolean(user)} />
                      <Badge variant="blue">{lab.category}</Badge>
                    </div>
                    <Button asChild className="mt-5">
                      <Link href={`/labs/${lab.slug}`}>{lab.is_locked && !course.purchased ? "Start Preview" : "Open lab"}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Skills learned" eyebrow="Practical capability">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {skillsLearned.map((skill) => <Outcome key={skill} icon={Sparkles} text={skill} />)}
            </div>
          </SectionCard>

          <SectionCard title="Who this is for" eyebrow="Fit">
            <div className="grid gap-3 md:grid-cols-2">
              {whoFor.map((item) => <Outcome key={item} icon={Users} text={item} />)}
            </div>
          </SectionCard>

          <SectionCard title="Earn a verifiable certificate" eyebrow="Certificate">
            <Card className="recommended-card">
              <CardContent className="p-5">
                <p className="text-sm leading-6 text-muted-foreground">
                  Complete lessons, pass required quizzes, submit required assignments, and generate a public RoboForge certificate with a verification URL.
                </p>
                {eligibility ? (
                  <div className="mt-4 grid gap-2 text-sm">
                    <p>Completion: {eligibility.completion_percentage}%</p>
                    <p>Quizzes passed: {eligibility.required_quizzes_passed ? "Yes" : "No"}</p>
                    <p>Assignments approved: {eligibility.required_assignments_approved ? "Yes" : "No"}</p>
                    {eligibility.reasons.map((reason) => <p key={reason} className="text-muted-foreground">- {reason}</p>)}
                    <Button className="mt-3 w-fit" onClick={generateCertificate} disabled={!eligibility.eligible}>Generate certificate</Button>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">Log in to see your certificate eligibility.</p>
                )}
              </CardContent>
            </Card>
          </SectionCard>

          <SectionCard title="Course FAQ" eyebrow="Before you buy">
            <Accordion type="single" collapsible className="rounded-lg border bg-card/60 px-4">
              {courseFaq.map(([question, answer]) => (
                <AccordionItem key={question} value={question}>
                  <AccordionTrigger>{question}</AccordionTrigger>
                  <AccordionContent><p className="text-muted-foreground">{answer}</p></AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </SectionCard>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="recommended-card overflow-hidden">
            <CardContent className="p-6">
              <Badge>Early Access</Badge>
              <h2 className="mt-4 font-display text-2xl font-semibold">Unlock the full robot arm build</h2>
              <p className="mt-3 text-3xl font-semibold text-primary">{currencyInr(course.price_inr)}</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Lifetime access to this course after verified payment. Includes premium lessons, CAD, code, notes, and integration workflow.
              </p>
              <div className="mt-6">
                {course.purchased ? (
                  <Button asChild className="w-full">
                    <Link href={`/courses/${course.slug}/lessons/${firstLesson?.slug ?? ""}`}>Continue Course</Link>
                  </Button>
                ) : (
                  <PaymentButton course={course} className="w-full" showCoupon />
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lab-panel">
            <CardContent className="p-6">
              <h2 className="font-display text-xl font-semibold">Tools required</h2>
              <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
                {course.tools_required.map((item) => <li key={item} className="flex gap-2"><Wrench className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{item}</li>)}
              </ul>
            </CardContent>
          </Card>

          <Card className="lab-panel">
            <CardContent className="p-6">
              <h2 className="font-display text-xl font-semibold">Prerequisites</h2>
              <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
                {course.prerequisites.map((item) => <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{item}</li>)}
              </ul>
            </CardContent>
          </Card>

          <Card className="lab-panel">
            <CardContent className="p-6">
              <h2 className="font-display text-xl font-semibold">Downloadables included</h2>
              <div className="mt-4 grid gap-3">
                {course.resources.map((resource) => <ResourceDownloadCard key={resource.id} resource={resource} />)}
                {!course.resources.length ? <p className="text-sm text-muted-foreground">Resources are added by the instructor.</p> : null}
              </div>
              <p className="mt-4 flex gap-2 text-xs text-muted-foreground"><Download className="h-4 w-4" /> Premium resources require verified purchase.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </section>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <Card className="lab-panel">
      <CardContent className="p-5">
        <Icon className="h-5 w-5 text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function SectionCard({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-semibold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Outcome({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
      <Icon className="h-5 w-5 text-primary" />
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
    </div>
  );
}
