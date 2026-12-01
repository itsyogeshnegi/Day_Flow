import { ISubscription, ISubscriptionSummary } from "@/types";
import {
  getSubscriptionsAction,
  createSubscriptionAction,
  updateSubscriptionAction,
  renewSubscriptionAction,
  deleteSubscriptionAction,
} from "@/app/actions/subscription.actions";

export interface SubscriptionsPayload {
  subscriptions: ISubscription[];
  summary: ISubscriptionSummary;
}

export class SubscriptionApiClient {
  static async list(params?: {
    kind?: string;
    status?: string;
    category?: string;
    search?: string;
  }): Promise<SubscriptionsPayload> {
    return getSubscriptionsAction(params);
  }

  static async create(payload: Partial<ISubscription>): Promise<ISubscription> {
    return createSubscriptionAction(payload);
  }

  static async update(id: string, payload: Partial<ISubscription>): Promise<ISubscription> {
    return updateSubscriptionAction(id, payload);
  }

  static async renew(id: string): Promise<ISubscription> {
    return renewSubscriptionAction(id);
  }

  static async remove(id: string): Promise<void> {
    await deleteSubscriptionAction(id);
  }
}
