import { sendNotification, setVapidDetails } from "web-push";
import { connectToDatabase } from "@/server/db/mongodb";
import { ReminderModel } from "@/server/models/Reminder";
import { PushSubscriptionRepository } from "@/server/repositories/push-subscription.repository";

export function getVapidPublicKey(): string {
  return (
    process.env.VAPID_PUBLIC_KEY ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    ""
  ).trim();
}

export function getVapidPrivateKey(): string {
  return (process.env.VAPID_PRIVATE_KEY || "").trim();
}

export function isWebPushConfigured(): boolean {
  return Boolean(getVapidPublicKey() && getVapidPrivateKey());
}

function configureVapid() {
  const pub = getVapidPublicKey();
  const priv = getVapidPrivateKey();
  const subject = (process.env.VAPID_SUBJECT || "mailto:notifications@dayflow.app").trim();
  if (!pub || !priv) {
    throw new Error("VAPID push keys are not configured.");
  }
  setVapidDetails(subject, pub, priv);
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export class WebPushService {
  static async sendToUser(
    userId: string,
    payload: PushNotificationPayload
  ): Promise<{ sent: number; failed: number }> {
    if (!isWebPushConfigured()) {
      return { sent: 0, failed: 0 };
    }
    configureVapid();

    const subs = await PushSubscriptionRepository.findByUserId(userId);
    if (subs.length === 0) return { sent: 0, failed: 0 };

    let sent = 0;
    let failed = 0;

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            JSON.stringify(payload)
          );
          sent++;
        } catch (err: any) {
          failed++;
          // Clean up expired / unsubscribed endpoints (410 Gone or 404 Not Found)
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            await PushSubscriptionRepository.removeByEndpoint(sub.endpoint);
          }
        }
      })
    );

    return { sent, failed };
  }

  /**
   * Finds all scheduled reminders whose scheduledAt <= now for users
   * with registered push subscriptions, dispatches lock-screen notifications,
   * and marks them delivered so they don't repeat.
   */
  static async dispatchDueReminders(targetUserId?: string): Promise<{
    remindersProcessed: number;
    notificationsSent: number;
  }> {
    if (!isWebPushConfigured()) {
      return { remindersProcessed: 0, notificationsSent: 0 };
    }

    const db = await connectToDatabase();
    if (!db) {
      return { remindersProcessed: 0, notificationsSent: 0 };
    }

    const allSubs = targetUserId
      ? await PushSubscriptionRepository.findByUserId(targetUserId)
      : await PushSubscriptionRepository.findAll();

    const subscribedUserIds = Array.from(new Set(allSubs.map((s) => s.userId)));
    if (subscribedUserIds.length === 0) {
      return { remindersProcessed: 0, notificationsSent: 0 };
    }

    const now = new Date();
    const dueReminders = await ReminderModel.find({
      userId: { $in: subscribedUserIds },
      status: "scheduled",
      scheduledAt: { $lte: now },
    })
      .limit(100)
      .exec();

    let notificationsSent = 0;

    for (const rem of dueReminders) {
      const targetUrl = String(rem.eventId || "").startsWith("sub_")
        ? "/subscriptions"
        : String(rem.eventId || "").startsWith("int_")
        ? "/interviews"
        : "/calendar";

      const result = await this.sendToUser(rem.userId, {
        title: "DayFlow Reminder",
        body: rem.eventTitle,
        url: targetUrl,
        tag: `reminder_${rem._id.toString()}`,
      });

      if (result.sent > 0) {
        notificationsSent += result.sent;
      }

      rem.status = "delivered";
      rem.deliveredAt = now;
      await rem.save();
    }

    return {
      remindersProcessed: dueReminders.length,
      notificationsSent,
    };
  }
}
