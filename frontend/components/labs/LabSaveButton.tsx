"use client";

import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LabSaveButton({ authenticated, saving, disabled = false, onClick }: { authenticated: boolean; saving: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={!authenticated || saving || disabled}>
      <Save className="h-4 w-4" />
      {!authenticated ? "Login to save" : saving ? "Saving..." : "Save progress"}
    </Button>
  );
}
