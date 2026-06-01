import type { Lab } from "@/types";

export type LabState = Record<string, unknown>;

export type SimulatorProps = {
  lab: Lab;
  initialState?: LabState | null;
  savedChallengeIds?: number[];
  isAuthenticated: boolean;
  isRunning?: boolean;
  isPaused?: boolean;
  isExpired?: boolean;
  onSave: (state: LabState, progressPercentage: number, completedChallengeIds: number[]) => Promise<void>;
  onComplete: (state: LabState, completedChallengeIds: number[]) => Promise<void>;
  onAttempt: (input: LabState, result: LabState, score?: number | null) => Promise<void>;
};
