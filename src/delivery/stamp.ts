import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/** Aplica a marca discreta (rodapé de cada página) com os dados do comprador. */
export async function stampPdf(bytes: Uint8Array, text: string): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  // Helvetica padrão só aceita Latin-1; troca o que não couber.
  const safe = text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "-");
  for (const page of doc.getPages()) {
    const { width } = page.getSize();
    const size = 7;
    page.drawText(safe, {
      x: Math.max(10, (width - font.widthOfTextAtSize(safe, size)) / 2), y: 12, size, font,
      color: rgb(0.5, 0.5, 0.5), opacity: 0.7,
    });
  }
  return doc.save();
}
