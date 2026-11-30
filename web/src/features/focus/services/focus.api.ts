import {
  IFocusSession,
  IFocusStats,
  IFocusSettings,
  ActiveSessionResponse,
  FocusHistoryResponse,
} from "../types/focus.types";
import { StartFocusSessionInput, FocusQueryInput, UpdateFocusSettingsInput } from "@/server/validators/focus.validator";
import {
  getActiveFocusSessionAction,
  startFocusSessionAction,
  pauseFocusSessionAction,
  resumeFocusSessionAction,
  completeFocusSessionAction,
  interruptFocusSessionAction,
  skipFocusBreakAction,
  getFocusHistoryAction,
  getFocusStatsAction,
  getFocusSettingsAction,
  updateFocusSettingsAction,
} from "@/app/actions/focus.actions";

export class FocusApi {
  static async getActiveSession(): Promise<ActiveSessionResponse> {
    return getActiveFocusSessionAction();
  }

  static async startSession(input: StartFocusSessionInput): Promise<IFocusSession> {
    return startFocusSessionAction(input);
  }

  static async pauseSession(sessionId: string): Promise<IFocusSession> {
    return pauseFocusSessionAction(sessionId);
  }

  static async resumeSession(sessionId: string): Promise<IFocusSession> {
    return resumeFocusSessionAction(sessionId);
  }

  static async completeSession(sessionId: string, notes?: string): Promise<IFocusSession> {
    return completeFocusSessionAction(sessionId, notes);
  }

  static async finishEarly(sessionId: string, notes?: string): Promise<IFocusSession> {
    return this.completeSession(sessionId, notes);
  }

  static async interruptSession(sessionId: string, notes?: string): Promise<IFocusSession> {
    return interruptFocusSessionAction(sessionId, notes);
  }

  static async skipBreak(sessionId: string): Promise<IFocusSession> {
    return skipFocusBreakAction(sessionId);
  }

  static async getHistory(filter?: FocusQueryInput): Promise<FocusHistoryResponse> {
    return getFocusHistoryAction(filter);
  }

  static async getStats(): Promise<IFocusStats> {
    return getFocusStatsAction();
  }

  static async getSettings(): Promise<IFocusSettings> {
    return getFocusSettingsAction();
  }

  static async updateSettings(input: UpdateFocusSettingsInput): Promise<IFocusSettings> {
    return updateFocusSettingsAction(input);
  }
}
