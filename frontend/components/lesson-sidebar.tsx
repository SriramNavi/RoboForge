import Link from "next/link";
import { CheckCircle2, Lock, PlayCircle } from "lucide-react";
import { LessonProgress } from "@/components/lesson-aids";
import { cn } from "@/lib/utils";
import type { CourseDetail } from "@/types";

export function LessonSidebar({ course, activeLessonSlug }: { course: CourseDetail; activeLessonSlug: string }) {
  const lessons = course.modules.flatMap((module) => module.lessons);
  const completed = lessons.filter((lesson) => lesson.completed).length;

  return (
    <aside className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-lg border bg-card/80 p-4 shadow-[0_0_28px_rgba(0,0,0,0.24)] scrollbar-thin">
      <h2 className="font-display text-lg font-semibold">{course.title}</h2>
      <div className="mt-4">
        <LessonProgress completed={completed} total={lessons.length} />
      </div>
      <div className="mt-4 grid gap-4">
        {course.modules.map((module) => (
          <div key={module.id}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-primary">{module.title}</p>
            <div className="grid gap-1">
              {module.lessons.map((lesson) => (
                <Link
                  key={lesson.id}
                  href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground",
                    activeLessonSlug === lesson.slug && "bg-primary/10 text-primary",
                  )}
                >
                  {lesson.completed ? <CheckCircle2 className="h-4 w-4" /> : lesson.is_locked ? <Lock className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                  <span className="line-clamp-1">{lesson.title}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
