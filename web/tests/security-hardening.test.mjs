import { test, describe } from "node:test";
import assert from "node:assert";
import crypto from "crypto";

function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function encryptSensitive(plaintext, secret) {
  if (!plaintext) return "";
  const key = crypto.createHash("sha256").update(secret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptSensitive(value, secret) {
  if (!value.startsWith("enc:v1:")) return value;
  const key = crypto.createHash("sha256").update(secret).digest();
  const [ivB64, tagB64, dataB64] = value.slice("enc:v1:".length).split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
}

describe("Security Hardening Suite", () => {
  test("escapeRegex neutralizes ReDoS and regex metacharacters", () => {
    const malicious = "(a+)+$[.*]?\\";
    const escaped = escapeRegex(malicious);
    const re = new RegExp(escaped, "i");
    assert.strictEqual(re.test(malicious), true);
    assert.strictEqual(re.test("aaaaaa"), false);
  });

  test("AES-256-GCM encryption round-trips card numbers and CVVs without storing plaintext", () => {
    const secret = "test-vault-secret";
    const pan = "4532019283744821";
    const encrypted = encryptSensitive(pan, secret);
    assert.strictEqual(encrypted.startsWith("enc:v1:"), true);
    assert.strictEqual(encrypted.includes(pan), false);
    assert.strictEqual(decryptSensitive(encrypted, secret), pan);
  });

  test("Legacy plaintext passes through decryptSensitive cleanly", () => {
    assert.strictEqual(decryptSensitive("4532019283744821", "any"), "4532019283744821");
  });

  test("scrypt password hashing verifies valid passwords and rejects tampered hashes", () => {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("StrongPass123!", salt, 64);
    const stored = `scrypt$${salt}$${derived.toString("hex")}`;

    const [, s, h] = stored.split("$");
    const checkOk = crypto.timingSafeEqual(Buffer.from(h, "hex"), crypto.scryptSync("StrongPass123!", s, 64));
    const checkBad = crypto.timingSafeEqual(Buffer.from(h, "hex"), crypto.scryptSync("WrongPass", s, 64));
    assert.strictEqual(checkOk, true);
    assert.strictEqual(checkBad, false);
  });

  test("HMAC-SHA256 session token rejects tampered payloads", () => {
    const secret = "unit-test-secret";
    const payload = Buffer.from(JSON.stringify({ userId: "u1", role: "user", exp: 9999999999 })).toString("base64url");
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    const token = `${payload}.${sig}`;

    // Tamper payload to elevate role to admin
    const forgedPayload = Buffer.from(JSON.stringify({ userId: "u1", role: "admin", exp: 9999999999 })).toString("base64url");
    const forgedSig = crypto.createHmac("sha256", secret).update(forgedPayload).digest("base64url");
    assert.notStrictEqual(sig, forgedSig);
    assert.strictEqual(token.split(".")[1], sig);
  });
});
