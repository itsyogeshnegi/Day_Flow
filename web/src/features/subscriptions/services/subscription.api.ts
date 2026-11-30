import { ISubscription, ISubscriptionSummary } from "@/types";

export interface SubscriptionsPayload {
  subscriptions: ISubscription[];
  summary: ISubscriptionSummary;
}

export class SubscriptionApiClient {
  static async list(params?: {
    status?: string;
    category?: string;
    search?: string;
  }): Promise<SubscriptionsPayload> {
    const sp = new URLSearchParams();
    if (params?.status) sp.set("status", params.status);
    if (params?.category) sp.set("category", params.category);
    if (params?.search) sp.set("search", params.search);
    const qs = sp.toString();

    const res = await fetch(`/api/v1/subscriptions${qs ? `?${qs}` : ""}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to fetch subscriptions");
    }
    return json.data;
  }

  static async create(payload: Partial<ISubscription>): Promise<ISubscription> {
    const res = await fetch("/api/v1/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to create subscription");
    }
    return json.data;
  }

  static async update(id: string, payload: Partial<ISubscription>): Promise<ISubscription> {
    const res = await fetch(`/api/v1/subscriptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to update subscription");
    }
    return json.data;
  }

  static async renew(id: string): Promise<ISubscription> {
    const res = await fetch(`/api/v1/subscriptions/${id}/renew`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to renew subscription");
    }
    return json.data;
  }

  static async remove(id: string): Promise<void> {
    const res = await fetch(`/api/v1/subscriptions/${id}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to delete subscription");
    }
  }
}
