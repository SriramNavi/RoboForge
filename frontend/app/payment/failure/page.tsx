"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PaymentFailurePage() {
  return (
    <Suspense fallback={<section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading payment status...</section>}>
      <PaymentFailureContent />
    </Suspense>
  );
}

function PaymentFailureContent() {
  const params = useSearchParams();
  const course = params.get("course") || "build-2dof-robot-arm";
  return (
    <section className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
      <Card className="mx-auto max-w-xl border-destructive/40 bg-destructive/10">
        <CardContent className="p-8 text-center">
          <XCircle className="mx-auto h-14 w-14 text-destructive" />
          <h1 className="mt-5 font-display text-3xl font-semibold">Payment not completed</h1>
          <p className="mt-3 text-muted-foreground">No course access was unlocked. You can retry checkout from the course page.</p>
          <Button asChild className="mt-6" variant="outline">
            <Link href={`/courses/${course}`}>Retry Payment</Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
