import Link from "next/link";
import { Lock, LogIn, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Lab } from "@/types";

export function LabAccessLock({ lab, isAuthenticated }: { lab: Lab; isAuthenticated: boolean }) {
  return (
    <Card className="border-primary/30 bg-primary/10">
      <CardContent className="p-8">
        <Lock className="h-8 w-8 text-primary" />
        <h2 className="mt-5 font-display text-3xl font-semibold">Unlock this lab with the full course</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          This interactive lab is part of the full RoboForge course workflow. Timed preview access can be enabled per lab; unlimited simulator time, progress saving, and completion require the related course.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!isAuthenticated ? (
            <Button asChild>
              <Link href={`/login?next=/labs/${lab.slug}`}>
                <LogIn className="h-4 w-4" />
                Login to continue
              </Link>
            </Button>
          ) : null}
          {lab.linked_course_slug ? (
            <>
              <Button asChild>
                <Link href={`/courses/${lab.linked_course_slug}`}>
                  <ShoppingBag className="h-4 w-4" />
                  Unlock Full Course
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/courses/${lab.linked_course_slug}`}>View Course</Link>
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link href="/courses">View Courses</Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
