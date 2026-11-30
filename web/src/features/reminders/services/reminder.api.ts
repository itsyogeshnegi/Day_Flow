import { IReminder } from "@/types";
import {
  getDueRemindersAction,
  getRemindersAction,
  acknowledgeReminderAction,
  dismissReminderAction,
} from "@/app/actions/reminder.actions";

export class ReminderApiClient {
  static async getDueReminders(): Promise<IReminder[]> {
    return getDueRemindersAction();
  }

  static async getUserReminders(limit = 30): Promise<IReminder[]> {
    return getRemindersAction(limit);
  }

  static async acknowledgeReminder(id: string): Promise<IReminder> {
    return acknowledgeReminderAction(id);
  }

  static async dismissReminder(id: string): Promise<IReminder> {
    return dismissReminderAction(id);
  }
}
