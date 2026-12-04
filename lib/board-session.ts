import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const BOARD_SESSION_SECONDS = 8 * 60 * 60;

export function boardCookieName(name: string) {
  return `board_${createHash("sha256").update(name).digest("hex").slice(0, 24)}`;
}

export function sameInviteCode(input: string, expected: string) {
  if (!/^[a-f0-9]{32}$/.test(expected)) return false;
  return timingSafeEqual(
    createHash("sha256").update(input).digest(),
    createHash("sha256").update(expected).digest(),
  );
}

export function createBoardSession(name: string, secret: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ name, expires: now + BOARD_SESSION_SECONDS * 1000 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyBoardSession(token: string | undefined, name: string, secret: string, now = Date.now()) {
  if (!token || token.length > 1024) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(expected, received)) return false;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    return session.name === name && typeof session.expires === "number" && session.expires > now && session.expires <= now + BOARD_SESSION_SECONDS * 1000;
  } catch {
    return false;
  }
}
