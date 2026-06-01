import type { Lab } from "@/types";

export const DEFAULT_LAB_PREVIEW_SECONDS = 180;

export function labPreviewDuration(lab: Pick<Lab, "preview_duration_seconds">) {
  return lab.preview_duration_seconds || DEFAULT_LAB_PREVIEW_SECONDS;
}

export function formatPreviewDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes}-min preview`;
}

export function formatLabTimer(seconds: number) {
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60).toString().padStart(2, "0");
  const remainder = (safe % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export function hasFullLabAccess(lab: Lab) {
  const requiresCourseUnlock = lab.requires_course_unlock !== false;
  return !requiresCourseUnlock || !lab.is_locked;
}

export function canPreviewLab(lab: Lab) {
  return lab.allow_guest_preview !== false && !hasFullLabAccess(lab);
}

export function labAccessLabel(lab: Lab, userLoggedIn: boolean) {
  if (hasFullLabAccess(lab)) return "Unlocked";
  if (userLoggedIn) return "Course Locked Preview";
  return "Timed Preview";
}

export function labAccessCopy(lab: Lab) {
  if (hasFullLabAccess(lab)) return "Unlimited Access";
  if (lab.linked_course_title) return `Unlock with ${lab.linked_course_title}`;
  return "Unlock with a RoboForge course";
}

export function labPrimaryCta(lab: Lab, userLoggedIn: boolean) {
  if (hasFullLabAccess(lab)) return lab.progress_percentage ? "Continue Lab" : "Start Lab";
  if (userLoggedIn) return "Preview Lab";
  return "Start Preview";
}
