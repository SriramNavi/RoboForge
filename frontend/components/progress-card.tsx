import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ProgressCard({
  title,
  progress,
  completed,
  total,
  href,
}: {
  title: string;
  progress: number;
  completed: number;
  total: number;
  href: string;
}) {
  return (
    <Card className="feature-card">
      <CardContent className="p-5">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        <div className="mt-4">
          <div className="mb-2 flex justify-between text-sm text-muted-foreground">
            <span>{completed} of {total} lessons</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <Button asChild className="mt-5" variant="outline" size="sm">
          <Link href={href}>
            Continue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
