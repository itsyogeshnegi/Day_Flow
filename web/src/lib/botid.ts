import { checkBotId } from "botid/server";

/**
 * Verifies the incoming request using Vercel BotID.
 * Runs live BotID verification on Vercel production deployments and safely
 * falls back if running outside Vercel or if BotID upstream verification returns an error.
 */
export async function verifyBotId() {
  try {
    const result = await checkBotId({
      developmentOptions: {
        isDevelopment: process.env.NODE_ENV !== "production" || process.env.VERCEL !== "1",
      },
    });
    if (typeof result?.isBot !== "boolean") {
      return { isHuman: true, isBot: false, isVerifiedBot: false, bypassed: true };
    }
    return result;
  } catch (err) {
    console.warn("BotID verification skipped due to upstream/config error:", err);
    return { isHuman: true, isBot: false, isVerifiedBot: false, bypassed: true };
  }
}
