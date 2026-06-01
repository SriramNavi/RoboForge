"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Lock, LogIn, ShoppingBag, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lab } from "@/types";

export function LabAccessExpiredModal({ lab, isAuthenticated }: { lab: Lab; isAuthenticated: boolean }) {
  const firstActionRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    firstActionRef.current?.focus();
  }, []);

  const courseHref = lab.linked_course_slug ? `/courses/${lab.linked_course_slug}` : "/courses";

  return (
    <div className="absolute inset-0 z-20 grid place-items-center overflow-hidden bg-black/78 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="lab-expired-title">
      <div className="max-h-[calc(100dvh-48px)] w-full max-w-xl overflow-hidden rounded-xl border border-primary/35 bg-[radial-gradient(circle_at_50%_0%,rgba(245,158,11,0.18),transparent_16rem),linear-gradient(180deg,rgba(15,23,42,0.98),rgba(3,7,18,0.98))] p-4 shadow-[0_0_44px_rgba(245,158,11,0.16)] sm:p-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/40 bg-primary/15 sm:h-12 sm:w-12">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        {!isAuthenticated ? (
          <>
            <h2 id="lab-expired-title" className="mt-4 font-display text-2xl font-semibold sm:text-3xl">Your free lab preview has ended</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Create a free RoboForge account or login to continue your robotics learning journey.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
              <Button asChild>
                <Link ref={firstActionRef} href={`/login?next=/labs/${lab.slug}?mode=run`}>
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/register?next=/labs/${lab.slug}?mode=run`}>
                  <UserPlus className="h-4 w-4" />
                  Register
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/courses">View Courses</Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 id="lab-expired-title" className="mt-4 font-display text-2xl font-semibold sm:text-3xl">Unlock the full lab experience</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              This lab is part of the complete RoboForge robotics course. Unlock the course to continue using interactive labs without limits.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
              <Button asChild>
                <Link ref={firstActionRef} href={courseHref}>
                  <ShoppingBag className="h-4 w-4" />
                  Unlock Course
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={courseHref}>View Course</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/labs">Back to Labs</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
