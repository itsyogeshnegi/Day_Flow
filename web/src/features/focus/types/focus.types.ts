import {
  IFocusSession,
  IFocusStats,
  IFocusSettings,
  FocusMode,
  FocusStatus,
  TaskPriority,
  TaskCategory,
} from "@/types";

export type {
  IFocusSession,
  IFocusStats,
  IFocusSettings,
  FocusMode,
  FocusStatus,
  TaskPriority,
  TaskCategory,
};

export interface ActiveSessionResponse {
  session: IFocusSession | null;
  cycleInfo: {
    cycleNumber: number;
    sequenceInCycle: number;
    totalInCycle: number;
    nextRecommendedMode: FocusMode;
  };
}

export interface FocusHistoryResponse {
  sessions: IFocusSession[];
  total: number;
  page: number;
  limit: number;
}
