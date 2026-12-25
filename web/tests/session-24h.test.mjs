import { test, describe } from "node:test";
import assert from "node:assert";
import crypto from "node:crypto";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours exact

function b64Url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function sign(payload, secret) {
  const enc = b64Url(JSON.stringify(payload));
  const sig = b64Url(crypto.createHmac("sha256", secret).update(enc).digest());
  return `${enc}.${sig}`;
}

function verifyAbsolute24h(token, secret, nowSec) {
  const [enc, sig] = token.split(".");
  if (!enc || !sig) return null;
  const expected = b64Url(crypto.createHmac("sha256", secret).update(enc).digest());
  if (sig !== expected) return null;
  const padded = enc.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (enc.length % 4)) % 4);
  const parsed = JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
  if (!parsed.userId || !parsed.exp || !parsed.iat) return null;
  if (parsed.exp <= nowSec || nowSec - parsed.iat >= SESSION_MAX_AGE_SECONDS) return null;
  return parsed;
}

describe("Absolute 24-Hour Session Expiration Suite", () => {
  const secret = "test-session-secret";

  test("SESSION_MAX_AGE_SECONDS is exactly 24 hours (86400 seconds)", () => {
    assert.strictEqual(SESSION_MAX_AGE_SECONDS, 86400);
  });

  test("Accepts a valid session within 24 hours of login", () => {
    const loginAt = 1_700_000_000;
    const token = sign(
      { userId: "u1", email: "a@b.com", role: "user", iat: loginAt, exp: loginAt + SESSION_MAX_AGE_SECONDS },
      secret
    );
    const result = verifyAbsolute24h(token, secret, loginAt + 86399);
    assert.ok(result);
    assert.strictEqual(result.userId, "u1");
  });

  test("Automatically rejects session at exactly 24 hours whether active or idle", () => {
    const loginAt = 1_700_000_000;
    const token = sign(
      { userId: "u1", email: "a@b.com", role: "user", iat: loginAt, exp: loginAt + SESSION_MAX_AGE_SECONDS },
      secret
    );
    assert.strictEqual(verifyAbsolute24h(token, secret, loginAt + 86400), null);
    assert.strictEqual(verifyAbsolute24h(token, secret, loginAt + 90000), null);
  });

  test("Rejects legacy 7-day tokens older than 24 hours immediately", () => {
    const loginAt = 1_700_000_000;
    const legacy7dToken = sign(
      { userId: "u1", email: "a@b.com", role: "user", iat: loginAt, exp: loginAt + 60 * 60 * 24 * 7 },
      secret
    );
    // 25 hours later, exp is still in the future, but iat age >= 24h -> rejected!
    assert.strictEqual(verifyAbsolute24h(legacy7dToken, secret, loginAt + 25 * 3600), null);
  });
});
