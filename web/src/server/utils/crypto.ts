import crypto from "crypto";

/**
 * Escapes special regular expression characters in user-supplied search strings
 * to prevent ReDoS and MongoDB $regex syntax errors.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ENC_PREFIX = "enc:v1:";

function getEncryptionKey(): Buffer | null {
  const rawSecret =
    process.env.CARD_ENCRYPTION_KEY ||
    process.env.ENCRYPTION_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    (process.env.NODE_ENV !== "production" ? "dayflow-local-dev-vault-key" : "");

  if (!rawSecret) return null;
  return crypto.createHash("sha256").update(rawSecret).digest();
}

/**
 * Encrypts sensitive field values (e.g. card number, CVV) with AES-256-GCM.
 */
export function encryptSensitive(plaintext: string): string {
  if (!plaintext) return "";
  if (plaintext.startsWith(ENC_PREFIX)) return plaintext;

  const key = getEncryptionKey();
  if (!key) return plaintext;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts AES-256-GCM encrypted values; passes through legacy plaintext safely.
 */
export function decryptSensitive(value: string): string {
  if (!value) return "";
  if (!value.startsWith(ENC_PREFIX)) return value;

  const key = getEncryptionKey();
  if (!key) return "";

  try {
    const payload = value.slice(ENC_PREFIX.length);
    const [ivB64, tagB64, dataB64] = payload.split(":");
    if (!ivB64 || !tagB64 || !dataB64) return "";

    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}
