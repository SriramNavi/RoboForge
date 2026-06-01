import { Badge } from "@/components/ui/badge";
import { formatPreviewDuration, hasFullLabAccess, labAccessLabel, labPreviewDuration } from "@/lib/labAccess";
import type { Lab } from "@/types";

export function LabAccessBadge({ lab, userLoggedIn }: { lab: Lab; userLoggedIn: boolean }) {
  if (hasFullLabAccess(lab)) {
    return <Badge className="bg-emerald-400 text-emerald-950 hover:bg-emerald-400">Unlocked</Badge>;
  }
  return (
    <Badge variant="outline" className="border-primary/50 text-primary">
      {labAccessLabel(lab, userLoggedIn)} · {formatPreviewDuration(labPreviewDuration(lab))}
    </Badge>
  );
}
