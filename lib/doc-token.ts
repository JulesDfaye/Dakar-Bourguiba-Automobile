import { createHmac, timingSafeEqual } from "crypto";

function sig(payload: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET manquant");
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/** Jeton signe a duree limitee pour partager un document avec un client (WhatsApp, email). */
export function signDoc(kind: string, id: string, days = 30) {
  const exp = Math.floor(Date.now() / 1000) + days * 86400;
  return `${exp}.${sig(`${kind}:${id}:${exp}`)}`;
}

export function verifyDoc(kind: string, id: string, token: string | null | undefined) {
  if (!token) return false;
  const [exp, s] = token.split(".");
  if (!exp || !s || Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = sig(`${kind}:${id}:${exp}`);
  if (expected.length !== s.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(s));
}
