import Link from "next/link";
import { CheckCircle2, Lock, PlayCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import type { CourseDetail } from "@/types";

export function CourseCurriculum({ course }: { course: CourseDetail }) {
  return (
    <Accordion type="multiple" defaultValue={course.modules.map((module) => String(module.id))} className="rounded-lg border bg-card/60 px-4">
      {course.modules.map((module) => (
        <AccordionItem key={module.id} value={String(module.id)}>
          <AccordionTrigger>
            <span>{module.title}</span>
          </AccordionTrigger>
          <AccordionContent>
            <p className="mb-4 text-sm text-muted-foreground">{module.description}</p>
            <div className="grid gap-2">
              {module.lessons.map((lesson) => (
                <Link
                  key={lesson.id}
                  href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-white/[0.03] p-3 text-sm transition hover:border-primary/40"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {lesson.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    ) : lesson.is_locked ? (
                      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <PlayCircle className="h-4 w-4 shrink-0 text-sky-300" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {lesson.is_free_preview ? <Badge variant="blue">Preview</Badge> : <Badge variant="outline">Premium</Badge>}
                    <span className="hidden text-xs text-muted-foreground sm:inline">{lesson.estimated_minutes} min</span>
                  </span>
                </Link>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
