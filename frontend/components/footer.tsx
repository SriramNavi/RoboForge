import Link from "next/link";
import { Cpu, Github, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="footer-grid relative z-10 overflow-hidden border-t border-white/10 bg-background/80">
      <div className="footer-energy-line absolute left-0 top-0 h-px w-full" />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-display text-lg font-semibold">
            <Cpu className="h-5 w-5 text-primary" />
            RoboForge
          </div>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Build Real Robots From Scratch through practical projects in mechanics, electronics, control, coding, ROS 2, simulation, and AI.
          </p>
        </div>
        <div className="grid gap-3 text-sm">
          <p className="font-semibold">Platform</p>
          <Link href="/courses" className="text-muted-foreground hover:text-foreground">Courses</Link>
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">Dashboard</Link>
          <Link href="/profile" className="text-muted-foreground hover:text-foreground">Profile</Link>
        </div>
        <div className="grid gap-3 text-sm">
          <p className="font-semibold">Contact</p>
          <span className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> hello@roboforge.in</span>
          <span className="flex items-center gap-2 text-muted-foreground"><Github className="h-4 w-4" /> robotics lab resources</span>
        </div>
      </div>
    </footer>
  );
}
