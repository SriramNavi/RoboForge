"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";
import type { CourseDetail, Lab } from "@/types";

const emptyLab = {
  title: "",
  slug: "",
  short_description: "",
  description: "",
  category: "Kinematics",
  difficulty: "Beginner",
  access_level: "FREE",
  linked_course_id: "",
  preview_duration_seconds: 180,
  requires_course_unlock: true,
  allow_guest_preview: true,
  estimated_minutes: 20,
  thumbnail_url: "",
  is_published: true,
  order_index: 10,
};

export default function AdminLabsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [selectedLabId, setSelectedLabId] = useState<number | null>(null);
  const [labForm, setLabForm] = useState(emptyLab);
  const [challengeForm, setChallengeForm] = useState({ title: "", description: "", order_index: 1 });
  const [loading, setLoading] = useState(true);

  const selectedLab = useMemo(() => labs.find((lab) => lab.id === selectedLabId) ?? labs[0] ?? null, [labs, selectedLabId]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) router.push("/dashboard");
  }, [authLoading, router, user]);

  useEffect(() => {
    async function load() {
      if (!user || user.role !== "ADMIN") return;
      try {
        const [labData, courseData] = await Promise.all([api.adminLabs(), api.adminCourses()]);
        setLabs(labData);
        setCourses(courseData);
        setSelectedLabId(labData[0]?.id ?? null);
      } catch (error) {
        toast({ title: "Could not load labs", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user]);

  async function reload() {
    const data = await api.adminLabs();
    setLabs(data);
    setSelectedLabId((current) => current ?? data[0]?.id ?? null);
  }

  async function createLab(event: FormEvent) {
    event.preventDefault();
    try {
      const payload = {
        ...labForm,
        linked_course_id: labForm.linked_course_id ? Number(labForm.linked_course_id) : null,
        thumbnail_url: labForm.thumbnail_url || null,
      };
      const created = await api.createLab(payload as Partial<Lab>);
      toast({ title: "Lab created" });
      setLabForm(emptyLab);
      await reload();
      setSelectedLabId(created.id);
    } catch (error) {
      toast({ title: "Could not create lab", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function togglePublish(lab: Lab) {
    try {
      await api.updateLab(lab.id, { is_published: !lab.is_published });
      toast({ title: lab.is_published ? "Lab unpublished" : "Lab published" });
      await reload();
    } catch (error) {
      toast({ title: "Could not update lab", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function updateSelectedLab(event: FormEvent) {
    event.preventDefault();
    if (!selectedLab) return;
    try {
      await api.updateLab(selectedLab.id, {
        title: selectedLab.title,
        short_description: selectedLab.short_description,
        description: selectedLab.description,
        category: selectedLab.category,
        difficulty: selectedLab.difficulty,
        access_level: selectedLab.access_level,
        linked_course_id: selectedLab.linked_course_id,
        preview_duration_seconds: selectedLab.preview_duration_seconds,
        requires_course_unlock: selectedLab.requires_course_unlock,
        allow_guest_preview: selectedLab.allow_guest_preview,
        estimated_minutes: selectedLab.estimated_minutes,
        is_published: selectedLab.is_published,
        order_index: selectedLab.order_index,
      });
      toast({ title: "Lab updated" });
      await reload();
    } catch (error) {
      toast({ title: "Could not update lab", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function deleteLab(lab: Lab) {
    if (!window.confirm(`Delete ${lab.title}?`)) return;
    try {
      await api.deleteLab(lab.id);
      toast({ title: "Lab deleted" });
      setSelectedLabId(null);
      await reload();
    } catch (error) {
      toast({ title: "Could not delete lab", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function addChallenge(event: FormEvent) {
    event.preventDefault();
    if (!selectedLab) return;
    try {
      await api.createLabChallenge(selectedLab.id, { ...challengeForm, success_criteria_json: { type: "manual" } });
      toast({ title: "Challenge added" });
      setChallengeForm({ title: "", description: "", order_index: challengeForm.order_index + 1 });
      await reload();
    } catch (error) {
      toast({ title: "Could not add challenge", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  function updateLocalLab(patch: Partial<Lab>) {
    if (!selectedLab) return;
    setLabs((items) => items.map((item) => item.id === selectedLab.id ? { ...item, ...patch } : item));
  }

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading lab editor...</section>;
  if (!user || user.role !== "ADMIN") return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <AdminSidebar />
        <div className="grid gap-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Admin lab management</p>
            <h1 className="mt-3 font-display text-4xl font-semibold">Interactive Labs</h1>
          </div>
          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <Card className="lab-panel">
              <CardContent className="p-6">
                <h2 className="font-display text-xl font-semibold">Create lab metadata</h2>
                <form onSubmit={createLab} className="mt-5 grid gap-3">
                  <Input placeholder="Title" value={labForm.title} onChange={(event) => setLabForm({ ...labForm, title: event.target.value })} required />
                  <Input placeholder="slug" value={labForm.slug} onChange={(event) => setLabForm({ ...labForm, slug: event.target.value })} required />
                  <Input placeholder="Short description" value={labForm.short_description} onChange={(event) => setLabForm({ ...labForm, short_description: event.target.value })} required />
                  <Textarea placeholder="Description" value={labForm.description} onChange={(event) => setLabForm({ ...labForm, description: event.target.value })} required />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder="Category" value={labForm.category} onChange={(event) => setLabForm({ ...labForm, category: event.target.value })} />
                    <select className="h-10 rounded-md border bg-background px-3 text-sm" value={labForm.difficulty} onChange={(event) => setLabForm({ ...labForm, difficulty: event.target.value })}>
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                    <select className="h-10 rounded-md border bg-background px-3 text-sm" value={labForm.access_level} onChange={(event) => setLabForm({ ...labForm, access_level: event.target.value })}>
                      <option value="FREE">FREE</option>
                      <option value="COURSE_LOCKED">COURSE_LOCKED</option>
                      <option value="PREMIUM">PREMIUM</option>
                    </select>
                    <Input type="number" placeholder="Minutes" value={labForm.estimated_minutes} onChange={(event) => setLabForm({ ...labForm, estimated_minutes: Number(event.target.value) })} />
                    <Input type="number" placeholder="Preview seconds" value={labForm.preview_duration_seconds} onChange={(event) => setLabForm({ ...labForm, preview_duration_seconds: Number(event.target.value) })} />
                  </div>
                  <select className="h-10 rounded-md border bg-background px-3 text-sm" value={labForm.linked_course_id} onChange={(event) => setLabForm({ ...labForm, linked_course_id: event.target.value })}>
                    <option value="">No linked course</option>
                    {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input type="checkbox" checked={labForm.is_published} onChange={(event) => setLabForm({ ...labForm, is_published: event.target.checked })} />
                    Published
                  </label>
                  <div className="grid gap-2 rounded-md border border-white/10 bg-black/20 p-3">
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input type="checkbox" checked={labForm.requires_course_unlock} onChange={(event) => setLabForm({ ...labForm, requires_course_unlock: event.target.checked })} />
                      Requires course unlock for unlimited access
                    </label>
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input type="checkbox" checked={labForm.allow_guest_preview} onChange={(event) => setLabForm({ ...labForm, allow_guest_preview: event.target.checked })} />
                      Allow guest timed preview
                    </label>
                  </div>
                  <Button type="submit"><Plus className="h-4 w-4" /> Create lab</Button>
                </form>
              </CardContent>
            </Card>
            <Card className="lab-panel">
              <CardContent className="p-6">
                <h2 className="font-display text-xl font-semibold">Existing labs</h2>
                <div className="mt-5 grid gap-3">
                  {labs.map((lab) => (
                    <div key={lab.id} className="rounded-md border bg-background/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button type="button" className="text-left font-semibold hover:text-primary" onClick={() => setSelectedLabId(lab.id)}>
                          {lab.title}
                        </button>
                        <div className="flex gap-2">
                          <Badge variant={lab.is_published ? "default" : "outline"}>{lab.is_published ? "Published" : "Draft"}</Badge>
                          <Button size="sm" variant="outline" onClick={() => togglePublish(lab)}>{lab.is_published ? "Unpublish" : "Publish"}</Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteLab(lab)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {lab.category} - {lab.access_level} - {lab.preview_duration_seconds}s preview - {lab.requires_course_unlock ? "course unlock" : "open access"} - {lab.challenges.length} challenges
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          {selectedLab ? (
            <div className="grid gap-5 xl:grid-cols-2">
              <Card className="lab-panel">
                <CardContent className="p-6">
                  <h2 className="font-display text-xl font-semibold">Edit selected lab</h2>
                  <form onSubmit={updateSelectedLab} className="mt-5 grid gap-3">
                    <Input value={selectedLab.title} onChange={(event) => updateLocalLab({ title: event.target.value })} />
                    <Input value={selectedLab.short_description} onChange={(event) => updateLocalLab({ short_description: event.target.value })} />
                    <Textarea value={selectedLab.description} onChange={(event) => updateLocalLab({ description: event.target.value })} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input value={selectedLab.category} onChange={(event) => updateLocalLab({ category: event.target.value })} />
                      <Input type="number" value={selectedLab.estimated_minutes} onChange={(event) => updateLocalLab({ estimated_minutes: Number(event.target.value) })} />
                      <Input type="number" value={selectedLab.preview_duration_seconds} onChange={(event) => updateLocalLab({ preview_duration_seconds: Number(event.target.value) })} />
                      <select className="h-10 rounded-md border bg-background px-3 text-sm" value={selectedLab.access_level} onChange={(event) => updateLocalLab({ access_level: event.target.value as Lab["access_level"] })}>
                        <option value="FREE">FREE</option>
                        <option value="COURSE_LOCKED">COURSE_LOCKED</option>
                        <option value="PREMIUM">PREMIUM</option>
                      </select>
                    </div>
                    <select className="h-10 rounded-md border bg-background px-3 text-sm" value={selectedLab.linked_course_id ?? ""} onChange={(event) => updateLocalLab({ linked_course_id: event.target.value ? Number(event.target.value) : null })}>
                      <option value="">No linked course</option>
                      {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                    </select>
                    <div className="grid gap-2 rounded-md border border-white/10 bg-black/20 p-3">
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input type="checkbox" checked={selectedLab.requires_course_unlock} onChange={(event) => updateLocalLab({ requires_course_unlock: event.target.checked })} />
                        Requires course unlock
                      </label>
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input type="checkbox" checked={selectedLab.allow_guest_preview} onChange={(event) => updateLocalLab({ allow_guest_preview: event.target.checked })} />
                        Allow guest preview
                      </label>
                      <p className="text-xs text-muted-foreground">Access label preview: {selectedLab.requires_course_unlock ? `${selectedLab.preview_duration_seconds}s timed preview before unlock` : "Unlimited access"}</p>
                    </div>
                    <Button type="submit"><Save className="h-4 w-4" /> Save metadata</Button>
                  </form>
                </CardContent>
              </Card>
              <Card className="lab-panel">
                <CardContent className="p-6">
                  <h2 className="font-display text-xl font-semibold">Challenges</h2>
                  <div className="mt-4 grid gap-2">
                    {selectedLab.challenges.map((challenge) => (
                      <div key={challenge.id} className="rounded-md border border-white/10 bg-black/20 p-3">
                        <p className="text-sm font-semibold">{challenge.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{challenge.description}</p>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={addChallenge} className="mt-5 grid gap-3">
                    <Input placeholder="Challenge title" value={challengeForm.title} onChange={(event) => setChallengeForm({ ...challengeForm, title: event.target.value })} required />
                    <Textarea placeholder="Challenge description" value={challengeForm.description} onChange={(event) => setChallengeForm({ ...challengeForm, description: event.target.value })} required />
                    <Button type="submit"><Plus className="h-4 w-4" /> Add challenge</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
