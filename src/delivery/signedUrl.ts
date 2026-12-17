import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token de download curto e assinado (HMAC-SHA256). A rota de download valida o token
 * E reconfere o acesso do usuário no banco — o token sozinho nunca dá acesso.
 * Formato: base64url(payload).base64url(assinatura)
 */
export interface DownloadClaims {
  userId: string;
  contentId: string;
  /** epoch ms */
  exp: number;
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

function sign(secret: string, payload: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createDownloadToken(
  secret: string,
  claims: Omit<DownloadClaims, "exp">,
  now: Date,
  ttlSeconds = 300,
): string {
  if (secret.length < 32) throw new Error("segredo de download deve ter >= 32 caracteres");
  const payload = b64(JSON.stringify({ ...claims, exp: now.getTime() + ttlSeconds * 1000 }));
  return `${payload}.${b64(sign(secret, payload))}`;
}

export function verifyDownloadToken(secret: string, token: string, now: Date): DownloadClaims | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(secret, payload);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as DownloadClaims;
    return claims.exp > now.getTime() ? claims : null;
  } catch {
    return null;
  }
}
