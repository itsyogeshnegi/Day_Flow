import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  let dbStatus: "connected" | "connecting" | "disconnected" | "fallback_memory" = "disconnected";

  try {
    const conn = await connectToDatabase();
    if (conn && mongoose.connection.readyState === 1) {
      dbStatus = "connected";
    } else if (mongoose.connection.readyState === 2) {
      dbStatus = "connecting";
    } else {
      dbStatus = "fallback_memory";
    }
  } catch {
    dbStatus = "fallback_memory";
  }

  const isHealthy = dbStatus === "connected" || dbStatus === "fallback_memory";
  const latency = Date.now() - startTime;

  return NextResponse.json(
    {
      status: isHealthy ? "healthy" : "degraded",
      version: "1.0.0",
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      latencyMs: latency,
      services: {
        api: "operational",
        database: dbStatus,
      },
    },
    {
      status: isHealthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
