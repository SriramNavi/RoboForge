"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";

export function WaitlistSection() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      await api.joinWaitlist({ email: email.trim(), source: "landing" });
      toast({ title: "You're on the RoboForge launch list", description: "We'll send practical course and launch updates." });
      setEmail("");
    } catch (error) {
      toast({ title: "Could not join waitlist", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="recommended-card overflow-hidden">
      <CardContent className="relative grid gap-6 p-6 lg:grid-cols-[1fr_0.9fr] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <MailCheck className="h-4 w-4" />
            Early access updates
          </div>
          <h2 className="mt-5 font-display text-3xl font-semibold">Get launch updates and new build releases.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Honest early-access updates for students, makers, and engineers who want robotics learning built around real projects.
          </p>
        </div>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="h-12 bg-background/80"
          />
          <Button type="submit" size="lg" disabled={loading}>
            {loading ? "Joining..." : "Get launch updates"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
