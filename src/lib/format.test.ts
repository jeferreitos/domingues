import { describe, expect, it } from "vitest";
import { endOfDayBR, fmtMoney, parseBRLToCents } from "./format";

describe("formatação", () => {
  it("converte reais em centavos", () => {
    expect(parseBRLToCents("49,90")).toBe(4990);
    expect(parseBRLToCents("R$ 1.200,00")).toBe(120000);
    expect(parseBRLToCents("29.9")).toBe(2990);
    expect(parseBRLToCents("")).toBeNull();
    expect(parseBRLToCents("abc")).toBeNaN();
    expect(parseBRLToCents("0")).toBeNaN();
  });
  it("fim do dia em Brasília", () => expect(endOfDayBR("2026-03-31").toISOString()).toBe("2026-04-01T02:59:59.000Z"));
  it("mostra com vírgula", () => expect(fmtMoney(1490)).toBe("14,90"));
});
