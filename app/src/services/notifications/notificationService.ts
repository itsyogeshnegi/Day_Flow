import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { SchedulableTriggerInputTypes } from "expo-notifications";
import { IEvent, IHabit } from "@/types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  } as any),
});

const CHANNEL_ID = "dayflow-reminders";

export class NotificationService {
  private static channelInitialized = false;

  static async setupNotificationChannels(): Promise<void> {
    if (Platform.OS === "android" && !this.channelInitialized) {
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: "DayFlow Reminders & Focus",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#4F46E5",
          sound: "default",
        });
        this.channelInitialized = true;
      } catch (err) {
        console.warn("Failed to create Android notification channel:", err);
      }
    }
  }

  static async requestPermissions(): Promise<boolean> {
    try {
      await this.setupNotificationChannels();
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      return finalStatus === "granted";
    } catch {
      return false;
    }
  }

  static async scheduleEventReminder(
    event: IEvent,
    offsetMinutes: number
  ): Promise<string | null> {
    try {
      const startAt = new Date(event.startAt).getTime();
      const triggerTime = startAt - offsetMinutes * 60 * 1000;
      const now = Date.now();

      if (triggerTime <= now) return null; // Already passed

      const triggerDate = new Date(triggerTime);

      return await Notifications.scheduleNotificationAsync({
        content: {
          title: `Upcoming: ${event.title}`,
          body:
            offsetMinutes === 0
              ? "Starting now!"
              : `Starting in ${offsetMinutes} minute${offsetMinutes > 1 ? "s" : ""}.`,
          sound: true,
          data: { eventId: event._id, type: "event_reminder" },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: CHANNEL_ID,
        },
      });
    } catch (err) {
      console.warn("Failed to schedule event reminder:", err);
      return null;
    }
  }

  static async scheduleHabitReminder(habit: IHabit): Promise<string | null> {
    if (!habit.reminderTimeLocal) return null;

    try {
      const [hoursStr, minutesStr] = habit.reminderTimeLocal.split(":");
      const hour = parseInt(hoursStr, 10);
      const minute = parseInt(minutesStr, 10);

      if (isNaN(hour) || isNaN(minute)) return null;

      return await Notifications.scheduleNotificationAsync({
        content: {
          title: `Habit Reminder: ${habit.name} 🔥`,
          body: habit.description || "Time to maintain your consistency streak today!",
          sound: true,
          data: { habitId: habit._id, type: "habit_reminder" },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      });
    } catch (err) {
      console.warn("Failed to schedule habit reminder:", err);
      return null;
    }
  }

  static async scheduleFocusComplete(
    durationSeconds: number,
    mode: "focus" | "short_break" | "long_break"
  ): Promise<string | null> {
    try {
      const isBreak = mode !== "focus";
      const title = isBreak ? "Break Completed! ⚡" : "Deep Focus Interval Completed! 🎯";
      const body = isBreak
        ? "Ready to dive back into deep productive work?"
        : "Excellent work! Take a refreshing break to recharge.";

      return await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: true,
          data: { type: "focus_timer_complete", mode },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(1, durationSeconds),
          channelId: CHANNEL_ID,
        },
      });
    } catch (err) {
      console.warn("Failed to schedule focus notification:", err);
      return null;
    }
  }

  static async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (err) {
      console.warn("Failed to cancel notification:", err);
    }
  }

  static async cancelAllScheduledNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (err) {
      console.warn("Failed to cancel all notifications:", err);
    }
  }
}
