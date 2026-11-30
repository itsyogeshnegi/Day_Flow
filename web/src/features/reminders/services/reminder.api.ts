import { IReminder } from "@/types";

export class ReminderApiClient {
  static async getDueReminders(): Promise<IReminder[]> {
    const res = await fetch("/api/v1/reminders/due");
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to fetch due reminders");
    }
    return json.data || [];
  }

  static async getUserReminders(limit = 30): Promise<IReminder[]> {
    const res = await fetch(`/api/v1/reminders?limit=${limit}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to fetch reminders");
    }
    return json.data || [];
  }

  static async acknowledgeReminder(id: string): Promise<IReminder> {
    const res = await fetch(`/api/v1/reminders/${id}/acknowledge`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to acknowledge reminder");
    }
    return json.data;
  }

  static async dismissReminder(id: string): Promise<IReminder> {
    const res = await fetch(`/api/v1/reminders/${id}/dismiss`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to dismiss reminder");
    }
    return json.data;
  }
}
