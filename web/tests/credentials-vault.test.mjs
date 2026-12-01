import { test, describe } from "node:test";
import assert from "node:assert";
import crypto from "node:crypto";
import { z } from "zod";

const safeUrlRefine = (val) => {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const createCredentialSchema = z.object({
  platform: z.string().trim().min(1).max(120),
  label: z.string().trim().max(120).optional().default(""),
  category: z
    .enum(["work", "personal", "banking", "cloud", "social", "shopping", "other"])
    .optional()
    .default("work"),
  usernameOrId: z.string().trim().min(1).max(250),
  password: z.string().min(1).max(500),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .refine(safeUrlRefine, "Login URL must start with http:// or https://")
    .optional()
    .default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  color: z.string().trim().max(30).optional().default("#6366f1"),
  isFavorite: z.boolean().optional().default(false),
});

function encryptAes256Gcm(plaintext, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

function decryptAes256Gcm(ciphertext, key) {
  const [, ivHex, tagHex, dataHex] = ciphertext.split(":");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

describe("Credentials & Password Vault Security Suite", () => {
  test("Validates valid credential payload with safe HTTPS URL", () => {
    const res = createCredentialSchema.safeParse({
      platform: "GitHub",
      label: "Work Account",
      category: "cloud",
      usernameOrId: "yogesh@company.com",
      password: "S3cure!Password#2026",
      websiteUrl: "https://github.com/login",
      isFavorite: true,
    });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.platform, "GitHub");
  });

  test("Rejects javascript: XSS URLs and missing password/ID", () => {
    const xss = createCredentialSchema.safeParse({
      platform: "Evil",
      usernameOrId: "user",
      password: "secret",
      websiteUrl: "javascript:alert(1)",
    });
    assert.strictEqual(xss.success, false);

    const emptyPw = createCredentialSchema.safeParse({
      platform: "GitHub",
      usernameOrId: "user",
      password: "",
    });
    assert.strictEqual(emptyPw.success, false);
  });

  test("Encrypts username, password, and notes with AES-256-GCM and round-trips", () => {
    const key = crypto.randomBytes(32);
    const rawPw = "Super$ecret!Pass#99";
    const encrypted = encryptAes256Gcm(rawPw, key);
    assert.ok(encrypted.startsWith("v1:"));
    assert.strictEqual(encrypted.includes(rawPw), false);
    assert.strictEqual(decryptAes256Gcm(encrypted, key), rawPw);
  });
});
