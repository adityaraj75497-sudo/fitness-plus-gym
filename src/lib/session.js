import crypto from "crypto";
import { cookies } from "next/headers";
const COOKIE_NAME = "fp_session";
function getSecret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("Missing SESSION_SECRET");
  return s;
}
export function createSessionToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 7 * 86400000 })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return data + "." + sig;
}
export function verifySessionToken(token) {
  try {
    if (!token || !token.includes(".")) return null;
    const [data, sig] = token.split(".");
    const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    return payload.exp && Date.now() <= payload.exp ? payload : null;
  } catch { return null; }
}
export async function getSession() {
  const jar = await cookies();
  return verifySessionToken(jar.get(COOKIE_NAME)?.value);
}
export function sessionCookieOptions() {
  return { name: COOKIE_NAME, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 86400 };
}
