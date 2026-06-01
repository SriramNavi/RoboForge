"use client";

import { useState } from "react";
import { Download, FileArchive, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getToken } from "@/lib/api";
import { toast } from "@/lib/toast";
import { absoluteApiUrl } from "@/lib/utils";
import type { Resource } from "@/types";

export function ResourceDownloadCard({ resource }: { resource: Resource }) {
  const [loading, setLoading] = useState(false);

  async function download() {
    setLoading(true);
    try {
      const token = getToken();
      const response = await fetch(absoluteApiUrl(resource.file_url), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error("Resource is locked or unavailable");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = resource.title;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast({ title: "Download failed", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="feature-card bg-card/70">
      <CardContent className="flex items-center justify-between gap-4 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary/20 bg-primary/10 text-primary">
            <FileArchive className="h-5 w-5" />
          </span>
          <div className="min-w-0">
          <p className="font-medium">{resource.title}</p>
          <p className="text-xs text-muted-foreground">{resource.file_type} {resource.is_premium ? "Premium" : "Free"}</p>
          </div>
        </div>
        {resource.is_locked ? (
          <Button disabled variant="outline" size="sm">
            <Lock className="h-4 w-4" />
            Locked
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={download} disabled={loading}>
            <Download className="h-4 w-4" />
            {loading ? "Downloading..." : "Download"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
