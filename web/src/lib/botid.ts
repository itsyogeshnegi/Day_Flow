import { checkBotId } from "botid/server";

/**
 * Verifies the incoming request using Vercel BotID.
 * Runs live BotID verification on Vercel production deployments and safely
 * treats local development / non-Vercel test environments as human.
 */
export async function verifyBotId() {
  return checkBotId({
    developmentOptions: {
      isDevelopment: process.env.NODE_ENV !== "production" || process.env.VERCEL !== "1",
    },
  });
}
