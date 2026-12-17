import { describe, it, expect } from "vitest";
import { createDownloadToken, verifyDownloadToken } from "./signedUrl";
import { watermarkText } from "./watermark";

const secret = "x".repeat(40);
const now = new Date("2026-03-10T12:00:00Z");
const claims = { userId: "u1", contentId: "c1" };

describe("token de download", () => {
  it("valida dentro do prazo", () => {
    const t = createDownloadToken(secret, claims, now, 300);
    expect(verifyDownloadToken(secret, t, new Date(now.getTime() + 299_000))).toMatchObject(claims);
  });
  it("expira", () => {
    const t = createDownloadToken(secret, claims, now, 300);
    expect(verifyDownloadToken(secret, t, new Date(now.getTime() + 301_000))).toBeNull();
  });
  it("rejeita adulteração do payload", () => {
    const t = createDownloadToken(secret, claims, now);
    const [, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ ...claims, userId: "u2", exp: now.getTime() + 1e9 })).toString("base64url");
    expect(verifyDownloadToken(secret, `${forged}.${sig}`, now)).toBeNull();
  });
  it("rejeita outro segredo e lixo", () => {
    const t = createDownloadToken(secret, claims, now);
    expect(verifyDownloadToken("y".repeat(40), t, now)).toBeNull();
    expect(verifyDownloadToken(secret, "abc", now)).toBeNull();
  });
  it("recusa segredo fraco", () => expect(() => createDownloadToken("curto", claims, now)).toThrow());
});

describe("marca d'água", () => {
  it("identifica o comprador", () =>
    expect(watermarkText({ name: "Ana", email: "a@x.com" }, now)).toBe("Licenciado para Ana <a@x.com> — 2026-03-10"));
});
