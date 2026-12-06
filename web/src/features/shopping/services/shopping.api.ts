"use client";

import { IShoppingList, IShoppingSummary } from "@/types";
import {
  addShoppingItemAction,
  createShoppingListAction,
  deleteShoppingListAction,
  getShoppingListsAction,
  removeShoppingItemAction,
  toggleShoppingItemAction,
  updateShoppingListAction,
} from "@/app/actions/shopping.actions";

export class ShoppingApiClient {
  static async list(params?: {
    category?: string;
    status?: string;
    search?: string;
  }): Promise<{ lists: IShoppingList[]; summary: IShoppingSummary }> {
    return getShoppingListsAction(params);
  }

  static async create(payload: Partial<IShoppingList>): Promise<IShoppingList> {
    return createShoppingListAction(payload as Record<string, any>);
  }

  static async update(id: string, payload: Partial<IShoppingList>): Promise<IShoppingList> {
    return updateShoppingListAction(id, payload as Record<string, any>);
  }

  static async toggleItem(
    listId: string,
    itemId: string,
    checked: boolean
  ): Promise<IShoppingList> {
    return toggleShoppingItemAction(listId, itemId, checked);
  }

  static async addItem(
    listId: string,
    item: { name: string; quantity?: string; estimatedPrice?: number | null }
  ): Promise<IShoppingList> {
    return addShoppingItemAction(listId, item);
  }

  static async removeItem(listId: string, itemId: string): Promise<IShoppingList> {
    return removeShoppingItemAction(listId, itemId);
  }

  static async remove(id: string): Promise<{ deleted: boolean }> {
    return deleteShoppingListAction(id);
  }
}
