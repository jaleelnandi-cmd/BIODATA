const STORAGE_KEY = "biodata_demo_session";

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toHex(sig);
}

export async function checkDemoAccess(): Promise<{ allowed: boolean; expiresAt: number | null }> {
  const secret = (import.meta.env.VITE_DEMO_LINK_SECRET as string | undefined) || "";
  // Secret set cheythittillengil local dev-il block cheyyilla
  if (!secret) return { allowed: true, expiresAt: null };

  const url = new URL(window.location.href);
  let expRaw = url.searchParams.get("exp");
  let sigRaw = url.searchParams.get("sig");

  if (expRaw && sigRaw) {
    const exp = Number(expRaw);
    if (Number.isFinite(exp) && Date.now() <= exp) {
      const expected = await hmacSha256Hex(secret, String(exp));
      if (expected.toLowerCase() === sigRaw.toLowerCase()) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ exp, sig: sigRaw }));
        url.searchParams.delete("exp");
        url.searchParams.delete("sig");
        window.history.replaceState({}, "", url.toString());
        return { allowed: true, expiresAt: exp };
      }
    }
  }

  const savedRaw = localStorage.getItem(STORAGE_KEY);
  if (!savedRaw) return { allowed: false, expiresAt: null };

  try {
    const saved = JSON.parse(savedRaw) as { exp: number; sig: string };
    if (!Number.isFinite(saved.exp) || Date.now() > saved.exp) {
      localStorage.removeItem(STORAGE_KEY);
      return { allowed: false, expiresAt: null };
    }
    const expected = await hmacSha256Hex(secret, String(saved.exp));
    if (expected.toLowerCase() !== String(saved.sig).toLowerCase()) {
      localStorage.removeItem(STORAGE_KEY);
      return { allowed: false, expiresAt: null };
    }
    return { allowed: true, expiresAt: saved.exp };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return { allowed: false, expiresAt: null };
  }
}
