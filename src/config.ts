/** WhatsApp para onde o cliente é direcionado nos produtos fechados (formato internacional, só dígitos). */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "5521993609090";

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** Frase da comunidade (resposta do cliente). */
export const SLOGAN = "Despertando pra acessar uma vida equilibrada e abundante";
export const INSTAGRAM_URL = "https://www.instagram.com/domingues_filippe/";
/** Antecedência mínima (horas) para remarcar sem perder a sessão — espelha products.min_notice_hours. */
export const MIN_NOTICE_HOURS = 1;
