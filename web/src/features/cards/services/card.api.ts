import { ISavedCard } from "@/types";

export class CardApiClient {
  static async list(params?: {
    cardType?: string;
    search?: string;
  }): Promise<ISavedCard[]> {
    const sp = new URLSearchParams();
    if (params?.cardType) sp.set("cardType", params.cardType);
    if (params?.search) sp.set("search", params.search);
    const qs = sp.toString();

    const res = await fetch(`/api/v1/cards${qs ? `?${qs}` : ""}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to fetch cards");
    }
    return json.data || [];
  }

  static async create(payload: Partial<ISavedCard>): Promise<ISavedCard> {
    const res = await fetch("/api/v1/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to save card");
    }
    return json.data;
  }

  static async update(id: string, payload: Partial<ISavedCard>): Promise<ISavedCard> {
    const res = await fetch(`/api/v1/cards/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to update card");
    }
    return json.data;
  }

  static async remove(id: string): Promise<void> {
    const res = await fetch(`/api/v1/cards/${id}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || "Failed to delete card");
    }
  }
}
