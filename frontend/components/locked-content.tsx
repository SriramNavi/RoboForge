import { Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PaymentButton } from "@/components/payment-button";
import type { CourseDetail } from "@/types";

export function LockedContent({ course }: { course: CourseDetail }) {
  return (
    <Card className="recommended-card shadow-glow">
      <CardContent className="p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold">Unlock the full robot arm build</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Premium lessons include CAD workflow, servo control code, kinematics, integration, and downloadable build files for the complete robot arm.
        </p>
        <div className="mt-6 flex justify-center">
          <PaymentButton course={course} />
        </div>
      </CardContent>
    </Card>
  );
}
