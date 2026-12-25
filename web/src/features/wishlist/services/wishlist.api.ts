"use client";

import { IWish, IWishSummary } from "@/types";
import {
  createWishAction,
  deleteWishAction,
  getWishesAction,
  updateWishAction,
} from "@/app/actions/wish.actions";

export class WishlistApiClient {
  static async list(params?: {
    type?: string;
    status?: string;
    search?: string;
  }): Promise<{ wishes: IWish[]; summary: IWishSummary }> {
    return getWishesAction(params);
  }

  static async create(payload: Partial<IWish>): Promise<IWish> {
    return createWishAction(payload as Record<string, any>);
  }

  static async update(id: string, payload: Partial<IWish>): Promise<IWish> {
    return updateWishAction(id, payload as Record<string, any>);
  }

  static async remove(id: string): Promise<{ deleted: boolean }> {
    return deleteWishAction(id);
  }
}
