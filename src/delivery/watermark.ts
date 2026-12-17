/**
 * Texto da marca discreta aplicada ao PDF de cada comprador (desestimula repasse).
 * A aplicação em si (pdf-lib) entra quando o PDF chegar — ver docs/ebook.md.
 */
export function watermarkText(buyer: { name: string; email: string }, date: Date): string {
  return `Licenciado para ${buyer.name} <${buyer.email}> — ${date.toISOString().slice(0, 10)}`;
}
