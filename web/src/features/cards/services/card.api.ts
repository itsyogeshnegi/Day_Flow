import { ISavedCard } from "@/types";
import {
  getCardsAction,
  createCardAction,
  updateCardAction,
  deleteCardAction,
} from "@/app/actions/card.actions";

export class CardApiClient {
  static async list(params?: {
    cardType?: string;
    search?: string;
  }): Promise<ISavedCard[]> {
    return getCardsAction(params);
  }

  static async create(payload: Partial<ISavedCard>): Promise<ISavedCard> {
    return createCardAction(payload);
  }

  static async update(id: string, payload: Partial<ISavedCard>): Promise<ISavedCard> {
    return updateCardAction(id, payload);
  }

  static async remove(id: string): Promise<void> {
    await deleteCardAction(id);
  }
}
