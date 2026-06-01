"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { CourseDetail } from "@/types";

const emptyCourse = {
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  level: "Beginner",
  domain: "Robotics Fundamentals",
  price_inr: 799,
  is_published: false,
  thumbnail_url: "",
  duration_text: "6 modules - 18 lessons - 5 hours",
};

export default function AdminCoursesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [courseForm, setCourseForm] = useState(emptyCourse);
  const [moduleForm, setModuleForm] = useState({ title: "", description: "", order_index: 1 });
  const [lessonForm, setLessonForm] = useState({ title: "", slug: "", content: "", is_free_preview: false, order_index: 1, estimated_minutes: 15 });
  const [resourceForm, setResourceForm] = useState({ title: "", file_url: "", file_type: "PDF", is_premium: true });
  const [loading, setLoading] = useState(true);

  const selectedCourse = useMemo(() => courses.find((course) => course.id === selectedCourseId) ?? courses[0], [courses, selectedCourseId]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) router.push("/dashboard");
  }, [authLoading, user, router]);

  useEffect(() => {
    async function load() {
      if (!user || user.role !== "ADMIN") return;
      try {
        const data = await api.adminCourses();
        setCourses(data);
        setSelectedCourseId(data[0]?.id ?? null);
        setSelectedModuleId(data[0]?.modules[0]?.id ?? null);
      } catch (error) {
        toast({ title: "Could not load courses", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user]);

  async function reload() {
    const data = await api.adminCourses();
    setCourses(data);
  }

  async function createCourse(event: FormEvent) {
    event.preventDefault();
    try {
      const created = await api.createCourse({ ...courseForm, thumbnail_url: courseForm.thumbnail_url || null });
      toast({ title: "Course created" });
      setCourseForm(emptyCourse);
      await reload();
      setSelectedCourseId(created.id);
    } catch (error) {
      toast({ title: "Could not create course", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function togglePublish(course: CourseDetail) {
    try {
      await api.updateCourse(course.id, { is_published: !course.is_published });
      toast({ title: course.is_published ? "Course unpublished" : "Course published" });
      await reload();
    } catch (error) {
      toast({ title: "Could not update course", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function deleteCourse(course: CourseDetail) {
    if (!window.confirm(`Delete ${course.title}?`)) return;
    try {
      await api.deleteCourse(course.id);
      toast({ title: "Course deleted" });
      await reload();
    } catch (error) {
      toast({ title: "Could not delete course", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function createModule(event: FormEvent) {
    event.preventDefault();
    if (!selectedCourse) return;
    try {
      await api.createModule(selectedCourse.id, moduleForm);
      toast({ title: "Module added" });
      setModuleForm({ title: "", description: "", order_index: moduleForm.order_index + 1 });
      await reload();
    } catch (error) {
      toast({ title: "Could not add module", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function createLesson(event: FormEvent) {
    event.preventDefault();
    if (!selectedModuleId) return;
    try {
      await api.createLesson(selectedModuleId, lessonForm);
      toast({ title: "Lesson added" });
      setLessonForm({ title: "", slug: "", content: "", is_free_preview: false, order_index: lessonForm.order_index + 1, estimated_minutes: 15 });
      await reload();
    } catch (error) {
      toast({ title: "Could not add lesson", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  async function createResource(event: FormEvent) {
    event.preventDefault();
    if (!selectedCourse) return;
    try {
      await api.createResource({ ...resourceForm, course_id: selectedCourse.id });
      toast({ title: "Resource added" });
      setResourceForm({ title: "", file_url: "", file_type: "PDF", is_premium: true });
      await reload();
    } catch (error) {
      toast({ title: "Could not add resource", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    }
  }

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading course editor...</section>;
  if (!user || user.role !== "ADMIN") return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <AdminSidebar />
        <div className="grid gap-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Admin course editor</p>
            <h1 className="mt-3 font-display text-4xl font-semibold">Courses, modules, lessons, resources</h1>
          </div>

          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <Card className="lab-panel">
              <CardContent className="p-6">
                <h2 className="font-display text-xl font-semibold">Create course</h2>
                <form onSubmit={createCourse} className="mt-5 grid gap-3">
                  <Input placeholder="Title" value={courseForm.title} onChange={(event) => setCourseForm({ ...courseForm, title: event.target.value })} required />
                  <Input placeholder="Slug" value={courseForm.slug} onChange={(event) => setCourseForm({ ...courseForm, slug: event.target.value })} required />
                  <Input placeholder="Subtitle" value={courseForm.subtitle} onChange={(event) => setCourseForm({ ...courseForm, subtitle: event.target.value })} />
                  <Textarea placeholder="Description" value={courseForm.description} onChange={(event) => setCourseForm({ ...courseForm, description: event.target.value })} required />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder="Level" value={courseForm.level} onChange={(event) => setCourseForm({ ...courseForm, level: event.target.value })} />
                    <Input placeholder="Domain" value={courseForm.domain} onChange={(event) => setCourseForm({ ...courseForm, domain: event.target.value })} />
                    <Input placeholder="Price INR" type="number" value={courseForm.price_inr} onChange={(event) => setCourseForm({ ...courseForm, price_inr: Number(event.target.value) })} />
                    <Input placeholder="Duration" value={courseForm.duration_text} onChange={(event) => setCourseForm({ ...courseForm, duration_text: event.target.value })} />
                  </div>
                  <Button type="submit"><Plus className="h-4 w-4" /> Create course</Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lab-panel">
              <CardContent className="p-6">
                <h2 className="font-display text-xl font-semibold">Existing courses</h2>
                <div className="mt-5 grid gap-3">
                  {courses.map((course) => (
                    <div key={course.id} className="rounded-md border bg-background/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button type="button" className="text-left font-semibold hover:text-primary" onClick={() => { setSelectedCourseId(course.id); setSelectedModuleId(course.modules[0]?.id ?? null); }}>
                          {course.title}
                        </button>
                        <div className="flex gap-2">
                          <Badge variant={course.is_published ? "default" : "outline"}>{course.is_published ? "Published" : "Draft"}</Badge>
                          <Button size="sm" variant="outline" onClick={() => togglePublish(course)}>{course.is_published ? "Unpublish" : "Publish"}</Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteCourse(course)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{course.modules.length} modules - {course.lessons_count} lessons</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {selectedCourse ? (
            <div className="grid gap-5 xl:grid-cols-3">
              <Card className="lab-panel">
                <CardContent className="p-6">
                  <h2 className="font-display text-xl font-semibold">Add module</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedCourse.title}</p>
                  <form onSubmit={createModule} className="mt-5 grid gap-3">
                    <Input placeholder="Module title" value={moduleForm.title} onChange={(event) => setModuleForm({ ...moduleForm, title: event.target.value })} required />
                    <Textarea placeholder="Description" value={moduleForm.description} onChange={(event) => setModuleForm({ ...moduleForm, description: event.target.value })} />
                    <Input type="number" placeholder="Order" value={moduleForm.order_index} onChange={(event) => setModuleForm({ ...moduleForm, order_index: Number(event.target.value) })} />
                    <Button type="submit">Add module</Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lab-panel">
                <CardContent className="p-6">
                  <h2 className="font-display text-xl font-semibold">Add lesson</h2>
                  <select className="mt-4 h-10 w-full rounded-md border bg-background px-3 text-sm" value={selectedModuleId ?? ""} onChange={(event) => setSelectedModuleId(Number(event.target.value))}>
                    {selectedCourse.modules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}
                  </select>
                  <form onSubmit={createLesson} className="mt-5 grid gap-3">
                    <Input placeholder="Lesson title" value={lessonForm.title} onChange={(event) => setLessonForm({ ...lessonForm, title: event.target.value })} required />
                    <Input placeholder="lesson-slug" value={lessonForm.slug} onChange={(event) => setLessonForm({ ...lessonForm, slug: event.target.value })} required />
                    <Textarea placeholder="Markdown content" value={lessonForm.content} onChange={(event) => setLessonForm({ ...lessonForm, content: event.target.value })} required />
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input type="checkbox" checked={lessonForm.is_free_preview} onChange={(event) => setLessonForm({ ...lessonForm, is_free_preview: event.target.checked })} />
                      Free preview
                    </label>
                    <Button type="submit">Add lesson</Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lab-panel">
                <CardContent className="p-6">
                  <h2 className="font-display text-xl font-semibold">Add resource</h2>
                  <form onSubmit={createResource} className="mt-5 grid gap-3">
                    <Input placeholder="Resource title" value={resourceForm.title} onChange={(event) => setResourceForm({ ...resourceForm, title: event.target.value })} required />
                    <Input placeholder="Local file name or path" value={resourceForm.file_url} onChange={(event) => setResourceForm({ ...resourceForm, file_url: event.target.value })} required />
                    <Input placeholder="PDF, ZIP, CAD" value={resourceForm.file_type} onChange={(event) => setResourceForm({ ...resourceForm, file_type: event.target.value })} />
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input type="checkbox" checked={resourceForm.is_premium} onChange={(event) => setResourceForm({ ...resourceForm, is_premium: event.target.checked })} />
                      Premium resource
                    </label>
                    <Button type="submit">Add resource</Button>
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
