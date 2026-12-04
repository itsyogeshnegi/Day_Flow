import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFocusSettingsSubdocument {
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  notificationEnabled: boolean;
  dailyFocusGoalMinutes?: number;
}

export interface IUserDocument extends Document {
  userId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  passwordHash?: string;
  adminProvisionedPasswordEnc?: string;
  vaultPinHash?: string;
  role: "admin" | "user";
  timezone: string;
  theme: "light" | "dark" | "system";
  focusSettings?: IFocusSettingsSubdocument;
  createdAt: Date;
  updatedAt: Date;
}

const FocusSettingsSchema = new Schema<IFocusSettingsSubdocument>(
  {
    focusDuration: { type: Number, default: 25, min: 1, max: 180 },
    shortBreakDuration: { type: Number, default: 5, min: 1, max: 60 },
    longBreakDuration: { type: Number, default: 15, min: 1, max: 60 },
    longBreakInterval: { type: Number, default: 4, min: 1, max: 12 },
    autoStartBreaks: { type: Boolean, default: false },
    autoStartFocus: { type: Boolean, default: false },
    soundEnabled: { type: Boolean, default: true },
    notificationEnabled: { type: Boolean, default: true },
    dailyFocusGoalMinutes: { type: Number, default: 100, min: 10, max: 720 },
  },
  { _id: false }
);

const UserSchema = new Schema<IUserDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    name: { type: String },
    avatarUrl: { type: String },
    passwordHash: { type: String, select: false },
    adminProvisionedPasswordEnc: { type: String, select: false },
    vaultPinHash: { type: String, select: false },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    timezone: { type: String, default: "Asia/Kolkata" },
    theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
    focusSettings: {
      type: FocusSettingsSchema,
      default: () => ({
        focusDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        longBreakInterval: 4,
        autoStartBreaks: false,
        autoStartFocus: false,
        soundEnabled: true,
        notificationEnabled: true,
      }),
    },
  },
  {
    timestamps: true,
  }
);

export const UserModel: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);
