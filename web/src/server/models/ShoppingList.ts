import mongoose, { Schema, Document, Model } from "mongoose";

export interface IShoppingItemSubdoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  quantity?: string;
  estimatedPrice?: number | null;
  checked: boolean;
}

export interface IShoppingListDocument extends Document {
  userId: string;
  title: string;
  dateKey: string;
  category: "groceries" | "medicines" | "household" | "electronics" | "personal" | "other";
  items: IShoppingItemSubdoc[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ShoppingItemSchema = new Schema<IShoppingItemSubdoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    quantity: { type: String, trim: true, maxlength: 60, default: "" },
    estimatedPrice: { type: Number, min: 0, default: null },
    checked: { type: Boolean, default: false },
  },
  { _id: true }
);

const ShoppingListSchema = new Schema<IShoppingListDocument>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    dateKey: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: ["groceries", "medicines", "household", "electronics", "personal", "other"],
      default: "groceries",
    },
    items: { type: [ShoppingItemSchema], default: [] },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  {
    timestamps: true,
  }
);

ShoppingListSchema.index({ userId: 1, dateKey: -1, createdAt: -1 });

export const ShoppingListModel: Model<IShoppingListDocument> =
  mongoose.models.ShoppingList ||
  mongoose.model<IShoppingListDocument>("ShoppingList", ShoppingListSchema);
