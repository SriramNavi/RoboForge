"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LabResetButton({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={disabled}>
      <RotateCcw className="h-4 w-4" />
      Reset
    </Button>
  );
}
