"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Lock, PlayCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cardHover, fadeUp } from "@/lib/motion";
import { currencyInr } from "@/lib/utils";
import type { Course } from "@/types";

export function CourseCard({ course }: { course: Course }) {
  const freePreviewCount = course.price_inr > 0 ? "Free previews" : "Free course";
  const progressWidth = Math.max(4, course.progress_percent);

  return (
    <motion.div variants={fadeUp} whileHover={cardHover} className="h-full">
      <Card className="course-card-motion h-full overflow-hidden">
        <CardContent className="p-0">
        <div className="moving-grid h-36 border-b border-white/10 bg-[radial-gradient(circle_at_30%_20%,rgba(245,158,11,0.28),transparent_12rem),linear-gradient(145deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))] p-5">
          <div className="flex items-center justify-between">
            <Badge variant="blue">{course.level}</Badge>
            <Badge variant={course.purchased ? "default" : "outline"}>{course.purchased ? "Unlocked" : course.price_inr ? "Paid" : "Free"}</Badge>
          </div>
          <div className="mt-12 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/70">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Flagship build workflow
          </div>
        </div>
        <div className="p-6">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{course.domain}</Badge>
            <Badge variant="blue">{freePreviewCount}</Badge>
            {course.price_inr > 0 ? <Badge>Premium unlock</Badge> : null}
          </div>
          <h3 className="mt-2 font-display text-xl font-semibold">{course.title}</h3>
          <p className="mt-3 text-sm font-medium leading-6 text-foreground/90">
            Build a working 2-DOF robot arm with CAD, code, servo control, and kinematics.
          </p>
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {course.duration_text}</span>
            <span className="flex items-center gap-1"><PlayCircle className="h-4 w-4" /> {course.lessons_count} lessons</span>
            {!course.purchased && course.price_inr > 0 ? <span className="flex items-center gap-1"><Lock className="h-4 w-4" /> {currencyInr(course.price_inr)}</span> : null}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs text-muted-foreground">
              <span>{course.progress_percent > 0 ? "Your progress" : "Build progress map"}</span>
              <span>{course.progress_percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div className="h-2 rounded-full bg-primary shadow-[0_0_16px_rgba(245,158,11,0.4)]" style={{ width: `${progressWidth}%` }} />
            </div>
          </div>
          <Button asChild className="mt-6 w-full">
            <Link href={`/courses/${course.slug}`}>
              Open Course
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <div className="mt-4 grid grid-cols-12 gap-1">
            {Array.from({ length: 12 }).map((_, index) => (
              <span
                key={index}
                className="h-1 rounded-full bg-primary/20"
                style={{ opacity: index < Math.max(2, Math.round(course.progress_percent / 9)) ? 0.9 : 0.22 }}
              />
            ))}
          </div>
        </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
