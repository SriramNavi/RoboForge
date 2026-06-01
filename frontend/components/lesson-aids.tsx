import type { ReactNode } from "react";
import { AlertTriangle, Lightbulb, Sigma, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function EngineeringNote({ children, title = "Engineering note" }: { children: ReactNode; title?: string }) {
  return (
    <Callout title={title} icon={Wrench} className="border-primary/30 bg-primary/10 text-primary">
      {children}
    </Callout>
  );
}

export function RoboticsTip({ children, title = "Robotics tip" }: { children: ReactNode; title?: string }) {
  return (
    <Callout title={title} icon={Lightbulb} className="border-sky-400/25 bg-sky-400/10 text-sky-200">
      {children}
    </Callout>
  );
}

export function LessonWarning({ children, title = "Build warning" }: { children: ReactNode; title?: string }) {
  return (
    <Callout title={title} icon={AlertTriangle} className="border-amber-500/30 bg-amber-500/10 text-amber-200">
      {children}
    </Callout>
  );
}

export function FormulaBlock({ formula, caption }: { formula: string; caption?: string }) {
  return (
    <Card className="border-sky-400/20 bg-black/50">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">
          <Sigma className="h-4 w-4" />
          Formula
        </div>
        <pre className="mt-4 overflow-x-auto rounded-md border border-white/10 bg-background/80 p-4 font-mono text-sm text-sky-100">
          {formula}
        </pre>
        {caption ? <p className="mt-3 text-sm text-muted-foreground">{caption}</p> : null}
      </CardContent>
    </Card>
  );
}

export function LessonProgress({ completed, total }: { completed: number; total: number }) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Module progress</span>
        <span>{percent}%</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted">
        <div className="h-2 rounded-full bg-primary shadow-[0_0_14px_rgba(245,158,11,0.42)]" style={{ width: `${Math.max(4, percent)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{completed} of {total} lessons complete</p>
    </div>
  );
}

function Callout({
  children,
  className,
  icon: Icon,
  title,
}: {
  children: ReactNode;
  className: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className={cn("rounded-lg border p-4", className)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold text-foreground">{title}</p>
          <div className="mt-1 text-sm leading-6 text-muted-foreground">{children}</div>
        </div>
      </div>
    </div>
  );
}
