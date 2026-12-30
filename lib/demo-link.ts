import crypto from "crypto";

export function signExpiry(exp: number, secret: string) {
  return crypto.createHmac("sha256", secret).update(String(exp)).digest("hex");
}

export function verifyExpiry(expRaw: string | null, sigRaw: string | null, secret: string) {
  if (!expRaw || !sigRaw || !secret) return false;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = signExpiry(exp, secret);
  const a = Buffer.from(sigRaw);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
