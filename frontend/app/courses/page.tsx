"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Filter, Radar, Search } from "lucide-react";
import { CourseCard } from "@/components/course-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { staggerContainer } from "@/lib/motion";
import { toast } from "@/lib/toast";
import type { Course } from "@/types";

const levels = ["All", "Beginner", "Intermediate", "Advanced"];
const domains = ["All", "Mechanical", "Electronics", "Embedded", "Control Systems", "ROS 2", "AI Robotics", "Robotics Fundamentals"];

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState("All");
  const [domain, setDomain] = useState("All");
  const [search, setSearch] = useState("");
  const [access, setAccess] = useState("All");
  const [sort, setSort] = useState("Newest");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (level !== "All") query.set("level", level);
        if (domain !== "All") query.set("domain", domain);
        const data = await api.courses(query.toString() ? `?${query}` : "");
        setCourses(data);
      } catch (error) {
        toast({ title: "Could not load courses", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [level, domain]);

  const domainOptions = useMemo(() => domains, []);
  const visibleCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return courses
      .filter((course) => !term || `${course.title} ${course.domain} ${course.description}`.toLowerCase().includes(term))
      .filter((course) => access === "All" || (access === "Free" ? course.price_inr === 0 : course.price_inr > 0))
      .sort((a, b) => {
        if (sort === "Price") return a.price_inr - b.price_inr;
        if (sort === "Popular") return b.lessons_count - a.lessons_count;
        return b.id - a.id;
      });
  }, [access, courses, search, sort]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
      >
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Courses</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-balance">Robotics project library</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
            Start with free previews, inspect the build roadmap, then unlock complete project workflows with CAD, code, and integration notes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 rounded-lg border bg-card/60 p-2">
          <Filter className="mt-2 h-4 w-4 text-muted-foreground" />
          {levels.map((item) => (
            <Button key={item} variant={level === item ? "default" : "outline"} size="sm" onClick={() => setLevel(item)}>{item}</Button>
          ))}
        </div>
      </motion.div>
      <div className="mt-5 flex flex-wrap gap-2">
        {domainOptions.map((item) => (
          <Button key={item} variant={domain === item ? "secondary" : "outline"} size="sm" onClick={() => setDomain(item)}>{item}</Button>
        ))}
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <Input placeholder="Search courses, domains, outcomes..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="flex gap-2">
          {["All", "Free", "Paid"].map((item) => <Button key={item} variant={access === item ? "default" : "outline"} size="sm" onClick={() => setAccess(item)}>{item}</Button>)}
        </div>
        <div className="flex gap-2">
          {["Newest", "Popular", "Price"].map((item) => <Button key={item} variant={sort === item ? "secondary" : "outline"} size="sm" onClick={() => setSort(item)}>{item}</Button>)}
        </div>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {["Free preview lessons", "Premium build files", "Progress tracking"].map((item, index) => (
          <Card key={item} className="lab-panel">
            <CardContent className="flex items-center gap-3 p-4">
              {index === 0 ? <Search className="h-5 w-5 text-primary" /> : <Radar className="h-5 w-5 text-primary" />}
              <p className="text-sm font-medium">{item}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {loading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-96 animate-pulse rounded-lg border bg-card/50" />
          ))}
        </div>
      ) : visibleCourses.length ? (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {visibleCourses.map((course) => <CourseCard key={course.id} course={course} />)}
        </motion.div>
      ) : (
        <Card className="mt-10 lab-panel">
          <CardContent className="p-8 text-center text-muted-foreground">
            <Search className="mx-auto mb-3 h-8 w-8 text-primary" />
            No courses match these filters. Try another level or domain.
          </CardContent>
        </Card>
      )}
    </section>
  );
}
