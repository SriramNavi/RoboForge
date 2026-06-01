"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clock, Filter, FlaskConical, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { LabCard } from "@/components/labs/LabCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatPreviewDuration, labPreviewDuration } from "@/lib/labAccess";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";
import type { Lab } from "@/types";

const categories = ["All", "Kinematics", "Control Systems", "Motion Planning", "Mobile Robotics"];

export default function LabsPage() {
  const { user } = useAuth();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLabs(await api.labs());
      } catch (error) {
        toast({ title: "Could not load labs", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const visibleLabs = useMemo(() => {
    const term = search.trim().toLowerCase();
    return labs
      .filter((lab) => category === "All" || lab.category === category)
      .filter((lab) => !term || `${lab.title} ${lab.category} ${lab.description}`.toLowerCase().includes(term));
  }, [category, labs, search]);

  const firstPreview = labs[0];
  const previewLabel = firstPreview ? formatPreviewDuration(labPreviewDuration(firstPreview)) : "3-min preview";

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_18%_0%,rgba(245,158,11,0.18),transparent_24rem),radial-gradient(circle_at_86%_8%,rgba(56,189,248,0.12),transparent_22rem),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 shadow-[0_0_44px_rgba(0,0,0,0.28)] sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Interactive Robotics Labs</p>
            <h1 className="mt-3 font-display text-5xl font-semibold text-balance">Interactive Robotics Labs</h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
              Try premium robotics simulators with timed previews, then unlock the full course experience for unlimited lab time and saved progress.
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
              Change parameters, move targets, tune controllers, and see how real robotics math behaves visually inside a dedicated fullscreen cockpit.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={firstPreview ? `/labs/${firstPreview.slug}?mode=run` : "/labs"}>
                Start {previewLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/courses">View Courses</Link>
            </Button>
          </div>
        </div>
      </div>

      <section className="mt-8 rounded-xl border border-primary/25 bg-primary/10 p-5 shadow-[0_0_32px_rgba(245,158,11,0.08)]">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Course-connected labs</p>
        <h2 className="mt-2 font-display text-2xl font-semibold">Labs are part of the full RoboForge course experience</h2>
        <p className="mt-3 max-w-4xl text-sm leading-6 text-muted-foreground">
          Every lab gives you a short timed preview. Unlock the full course to use the labs without limits, save progress, and complete challenges.
        </p>
      </section>

      <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_auto]">
        <Input placeholder="Search labs, concepts, or categories..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="flex flex-wrap gap-2 rounded-lg border bg-card/60 p-2">
          <Filter className="mt-2 h-4 w-4 text-muted-foreground" />
          {categories.map((item) => (
            <Button key={item} size="sm" variant={category === item ? "default" : "outline"} onClick={() => setCategory(item)}>{item}</Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-lg border bg-card/50" />)}
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {visibleLabs.map((lab) => <LabCard key={lab.id} lab={lab} userLoggedIn={Boolean(user)} />)}
        </div>
      )}

      <section className="mt-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Why labs?</p>
        <h2 className="mt-3 font-display text-3xl font-semibold">Watch less, experiment more</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            ["Change parameters and observe behavior", SlidersHorizontal],
            ["Understand robotics math visually", FlaskConical],
            ["Connect theory to real systems", ShieldCheck],
            ["Save progress as you tune", Clock],
          ].map(([text, Icon]) => (
            <Card key={text as string} className="lab-panel">
              <CardContent className="p-5">
                <Icon className="h-5 w-5 text-primary" />
                <p className="mt-4 text-sm font-medium">{text as string}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </section>
  );
}
