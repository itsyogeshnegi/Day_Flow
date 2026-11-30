import {
  IFocusSession,
  IFocusStats,
  IFocusSettings,
  ActiveSessionResponse,
  FocusHistoryResponse,
} from "../types/focus.types";
import { StartFocusSessionInput, FocusQueryInput, UpdateFocusSettingsInput } from "@/server/validators/focus.validator";

export class FocusApi {
  static async getActiveSession(): Promise<ActiveSessionResponse> {
    const res = await fetch("/api/v1/focus-sessions/active");
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to fetch active session");
    }
    return json.data;
  }

  static async startSession(input: StartFocusSessionInput): Promise<IFocusSession> {
    const res = await fetch("/api/v1/focus-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!json.success) {
      const err = new Error(json.error || "Failed to start focus session");
      (err as any).status = res.status;
      throw err;
    }
    return json.data;
  }

  static async pauseSession(sessionId: string): Promise<IFocusSession> {
    const res = await fetch(`/api/v1/focus-sessions/${sessionId}/pause`, {
      method: "POST",
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to pause session");
    }
    return json.data;
  }

  static async resumeSession(sessionId: string): Promise<IFocusSession> {
    const res = await fetch(`/api/v1/focus-sessions/${sessionId}/resume`, {
      method: "POST",
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to resume session");
    }
    return json.data;
  }

  static async completeSession(sessionId: string, notes?: string): Promise<IFocusSession> {
    const res = await fetch(`/api/v1/focus-sessions/${sessionId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to complete session");
    }
    return json.data;
  }

  static async finishEarly(sessionId: string, notes?: string): Promise<IFocusSession> {
    return this.completeSession(sessionId, notes);
  }

  static async interruptSession(sessionId: string, notes?: string): Promise<IFocusSession> {
    const res = await fetch(`/api/v1/focus-sessions/${sessionId}/interrupt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to interrupt session");
    }
    return json.data;
  }

  static async skipBreak(sessionId: string): Promise<IFocusSession> {
    const res = await fetch(`/api/v1/focus-sessions/${sessionId}/skip`, {
      method: "POST",
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to skip break");
    }
    return json.data;
  }

  static async getHistory(filter?: FocusQueryInput): Promise<FocusHistoryResponse> {
    const params = new URLSearchParams();
    if (filter?.mode) params.set("mode", filter.mode);
    if (filter?.status) params.set("status", filter.status);
    if (filter?.taskId) params.set("taskId", filter.taskId);
    if (filter?.startDate) params.set("startDate", filter.startDate);
    if (filter?.endDate) params.set("endDate", filter.endDate);
    if (filter?.limit) params.set("limit", filter.limit.toString());
    if (filter?.page) params.set("page", filter.page.toString());

    const res = await fetch(`/api/v1/focus-sessions?${params.toString()}`);
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to fetch focus history");
    }
    return {
      sessions: json.data || [],
      total: json.meta?.total || 0,
      page: json.meta?.page || 1,
      limit: json.meta?.limit || 20,
    };
  }

  static async getStats(): Promise<IFocusStats> {
    const res = await fetch("/api/v1/focus-sessions/stats");
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to fetch focus stats");
    }
    return json.data;
  }

  static async getSettings(): Promise<IFocusSettings> {
    const res = await fetch("/api/v1/focus-sessions/settings");
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to fetch focus settings");
    }
    return json.data;
  }

  static async updateSettings(settings: UpdateFocusSettingsInput): Promise<IFocusSettings> {
    const res = await fetch("/api/v1/focus-sessions/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to update focus settings");
    }
    return json.data;
  }
}
