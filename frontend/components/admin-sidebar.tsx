import Link from "next/link";
import { Award, BookOpen, ClipboardCheck, FileArchive, FlaskConical, Gauge, ReceiptIndianRupee, Tags, Users } from "lucide-react";

export function AdminSidebar() {
  return (
    <aside className="sticky top-20 self-start rounded-lg border bg-card/80 p-4 shadow-[0_0_28px_rgba(0,0,0,0.22)]">
      <p className="mb-1 font-display text-lg font-semibold">Admin</p>
      <p className="mb-4 text-xs text-muted-foreground">Course operations</p>
      <nav className="grid gap-2 text-sm">
        {[
          ["/admin", "Overview", Gauge],
          ["/admin/courses", "Courses", BookOpen],
          ["/admin/labs", "Labs", FlaskConical],
          ["/admin/users", "Users", Users],
          ["/admin/purchases", "Purchases", ReceiptIndianRupee],
          ["/admin/coupons", "Coupons", Tags],
          ["/admin/certificates", "Certificates", Award],
          ["/admin/quizzes", "Quizzes", ClipboardCheck],
          ["/admin/assignments", "Assignments", ClipboardCheck],
          ["/admin/resources", "Resources", FileArchive],
        ].map(([href, label, Icon]) => (
          <Link key={href as string} href={href as string} className="flex items-center gap-2 rounded-md px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <Icon className="h-4 w-4" />
            {label as string}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
