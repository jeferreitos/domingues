import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { stampPdf } from "./stamp";

describe("marca no PDF", () => {
  it("mantém as páginas e devolve PDF válido, mesmo com acentos e símbolos", async () => {
    const d = await PDFDocument.create(); d.addPage(); d.addPage();
    const out = await stampPdf(await d.save(), "Licenciado para José <j@x.com> — 2026-03-10 ✓");
    expect((await PDFDocument.load(out)).getPageCount()).toBe(2);
  });
});
