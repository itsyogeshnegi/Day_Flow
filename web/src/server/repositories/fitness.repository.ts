import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import {
  FoodEntryModel,
  ExerciseEntryModel,
  FitnessGoalModel,
} from "@/server/models/Fitness";
import { memoryDb } from "./memoryStore";
import {
  IExerciseEntry,
  IFitnessDashboard,
  IFitnessGoal,
  IFoodEntry,
} from "@/types";
import {
  CreateExerciseEntryInput,
  CreateFoodEntryInput,
  UpsertFitnessGoalInput,
} from "../validators/fitness.validator";

function normalizeFood(doc: any): IFoodEntry {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    dateKey: doc.dateKey,
    mealType: doc.mealType || "lunch",
    foodName: doc.foodName,
    portionSize: doc.portionSize || "1 serving",
    calories: Number(doc.calories || 0),
    proteinGrams: Number(doc.proteinGrams || 0),
    carbsGrams: Number(doc.carbsGrams || 0),
    fatGrams: Number(doc.fatGrams || 0),
    aiDetected: Boolean(doc.aiDetected),
    confidenceNote: doc.confidenceNote || "",
    notes: doc.notes || "",
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

function normalizeExercise(doc: any): IExerciseEntry {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    dateKey: doc.dateKey,
    activityType: doc.activityType || "running",
    title: doc.title,
    durationMinutes: Number(doc.durationMinutes || 0),
    distanceKm: doc.distanceKm != null ? Number(doc.distanceKm) : null,
    caloriesBurned: Number(doc.caloriesBurned || 0),
    notes: doc.notes || "",
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

export class FitnessRepository {
  static async getGoal(userId: string): Promise<IFitnessGoal> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await FitnessGoalModel.findOne({ userId }).lean().exec();
      return {
        dailyCalorieGoal: doc ? Number(doc.dailyCalorieGoal || 2000) : 2000,
        dailyBurnGoal: doc ? Number(doc.dailyBurnGoal || 400) : 400,
      };
    }

    const mem = memoryDb.fitnessGoals[userId];
    return mem || { dailyCalorieGoal: 2000, dailyBurnGoal: 400 };
  }

  static async upsertGoal(
    userId: string,
    input: UpsertFitnessGoalInput
  ): Promise<IFitnessGoal> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await FitnessGoalModel.findOneAndUpdate(
        { userId },
        { $set: input },
        { upsert: true, new: true, runValidators: true }
      )
        .lean()
        .exec();
      return {
        dailyCalorieGoal: Number(doc!.dailyCalorieGoal),
        dailyBurnGoal: Number(doc!.dailyBurnGoal),
      };
    }

    memoryDb.fitnessGoals[userId] = { ...input };
    return memoryDb.fitnessGoals[userId];
  }

  static async getDashboardForDate(
    userId: string,
    dateKey: string
  ): Promise<IFitnessDashboard> {
    const db = await connectToDatabase();
    let foods: IFoodEntry[] = [];
    let exercises: IExerciseEntry[] = [];

    if (db) {
      const [foodDocs, exerciseDocs] = await Promise.all([
        FoodEntryModel.find({ userId, dateKey }).sort({ createdAt: -1 }).lean().exec(),
        ExerciseEntryModel.find({ userId, dateKey }).sort({ createdAt: -1 }).lean().exec(),
      ]);
      foods = foodDocs.map(normalizeFood);
      exercises = exerciseDocs.map(normalizeExercise);
    } else {
      foods = memoryDb.foodEntries
        .filter((f) => f.userId === userId && f.dateKey === dateKey)
        .map(normalizeFood);
      exercises = memoryDb.exerciseEntries
        .filter((ex) => ex.userId === userId && ex.dateKey === dateKey)
        .map(normalizeExercise);
    }

    const goal = await this.getGoal(userId);

    const caloriesConsumed = foods.reduce((sum, f) => sum + f.calories, 0);
    const proteinGrams = Math.round(foods.reduce((sum, f) => sum + f.proteinGrams, 0));
    const carbsGrams = Math.round(foods.reduce((sum, f) => sum + f.carbsGrams, 0));
    const fatGrams = Math.round(foods.reduce((sum, f) => sum + f.fatGrams, 0));

    const caloriesBurned = exercises.reduce((sum, e) => sum + e.caloriesBurned, 0);
    const totalExerciseMinutes = exercises.reduce((sum, e) => sum + e.durationMinutes, 0);
    const totalDistanceKm =
      Math.round(exercises.reduce((sum, e) => sum + (e.distanceKm || 0), 0) * 100) / 100;

    const netCalories = Math.round(caloriesConsumed - caloriesBurned);
    const remainingCalories = Math.round(goal.dailyCalorieGoal - netCalories);

    return {
      dateKey,
      goal,
      foods,
      exercises,
      summary: {
        caloriesConsumed: Math.round(caloriesConsumed),
        caloriesBurned: Math.round(caloriesBurned),
        netCalories,
        remainingCalories,
        proteinGrams,
        carbsGrams,
        fatGrams,
        totalExerciseMinutes,
        totalDistanceKm,
      },
    };
  }

  static async createFoodEntry(
    userId: string,
    input: CreateFoodEntryInput
  ): Promise<IFoodEntry> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await FoodEntryModel.create({ ...input, userId });
      return normalizeFood(doc.toObject());
    }

    const now = new Date().toISOString();
    const raw = {
      ...input,
      _id: `food_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.foodEntries.unshift(raw);
    return normalizeFood(raw);
  }

  static async deleteFoodEntry(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await FoodEntryModel.deleteOne({ _id: id, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const prev = memoryDb.foodEntries.length;
    memoryDb.foodEntries = memoryDb.foodEntries.filter(
      (f) => !(f._id === id && f.userId === userId)
    );
    return memoryDb.foodEntries.length < prev;
  }

  static async createExerciseEntry(
    userId: string,
    input: CreateExerciseEntryInput
  ): Promise<IExerciseEntry> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await ExerciseEntryModel.create({ ...input, userId });
      return normalizeExercise(doc.toObject());
    }

    const now = new Date().toISOString();
    const raw = {
      ...input,
      _id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.exerciseEntries.unshift(raw);
    return normalizeExercise(raw);
  }

  static async deleteExerciseEntry(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ExerciseEntryModel.deleteOne({ _id: id, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const prev = memoryDb.exerciseEntries.length;
    memoryDb.exerciseEntries = memoryDb.exerciseEntries.filter(
      (e) => !(e._id === id && e.userId === userId)
    );
    return memoryDb.exerciseEntries.length < prev;
  }
}
