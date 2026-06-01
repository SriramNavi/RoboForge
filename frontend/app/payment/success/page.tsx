"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading payment status...</section>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}

function PaymentSuccessContent() {
  const params = useSearchParams();
  const course = params.get("course") || "build-2dof-robot-arm";
  return (
    <section className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
      <Card className="mx-auto max-w-xl border-primary/40 bg-primary/10 shadow-glow">
        <CardContent className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
          <h1 className="mt-5 font-display text-3xl font-semibold">Payment verified</h1>
          <p className="mt-3 text-muted-foreground">Your course is unlocked. Continue into the premium build workflow.</p>
          <Button asChild className="mt-6">
            <Link href={`/courses/${course}`}>Continue Course</Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
