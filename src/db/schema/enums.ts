import { pgEnum } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["CLIENT", "ADMIN"]);

/** Tipo do produto define o "formato de entrega" (o que a agenda/conteúdo faz). */
export const productKind = pgEnum("product_kind", [
  "THERAPY", // sessões individuais agendadas
  "MENTORING_1ON1", // Jornada D7
  "MENTORING_GROUP", // D7 em grupo (encontros com turma)
  "STUDY_GROUP", // estudo bíblico (encontros recorrentes)
  "EBOOK", // conteúdo digital
  "CONTENT_MENTORING", // Despertar Digital
]);

/** Como alguém chega ao produto. */
export const acquisitionMode = pgEnum("acquisition_mode", [
  "OPEN", // compra direta no app
  "GATED", // fechado: só após call/apresentação + liberação manual
]);

/** Como o acesso expira. */
export const expiryPolicy = pgEnum("expiry_policy", [
  "NEVER", // vitalício
  "FIXED_DAYS", // N dias a partir da liberação
  "FIXED_DATE", // data fixa (ex.: fim da turma)
  "PER_PERIOD", // enquanto o período pago estiver vigente (recorrência)
]);

export const priceAudience = pgEnum("price_audience", ["MEMBER", "VISITOR"]);
export const billingType = pgEnum("billing_type", ["ONE_TIME", "RECURRING"]);

export const entitlementStatus = pgEnum("entitlement_status", [
  "ACTIVE",
  "EXPIRED",
  "REVOKED",
]);
export const entitlementSource = pgEnum("entitlement_source", [
  "PURCHASE",
  "MANUAL", // liberado pela equipe
  "IMPORT", // migração de clientes existentes
]);

export const accessRequestStatus = pgEnum("access_request_status", [
  "REQUESTED", // pessoa pediu / foi indicada
  "CALL_SCHEDULED",
  "APPROVED", // liberada para comprar (ou liberada direto)
  "REJECTED",
  "CANCELLED",
]);

export const orderStatus = pgEnum("order_status", [
  "PENDING",
  "PAID",
  "CANCELLED",
  "EXPIRED",
  "REFUNDED",
]);
export const paymentMethod = pgEnum("payment_method", ["PIX", "CARD"]);
export const paymentStatus = pgEnum("payment_status", [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "CHARGEBACK",
]);

export const eventType = pgEnum("event_type", [
  "SESSION", // 1:1 (terapia / mentoria individual)
  "GROUP_MEETING", // encontro de grupo (mentoria em grupo / estudo bíblico / Despertar Digital)
  "BLOCK", // bloqueio de agenda (indisponibilidade)
]);
export const eventStatus = pgEnum("event_status", [
  "SCHEDULED",
  "CANCELLED",
  "COMPLETED",
]);
export const participantStatus = pgEnum("participant_status", [
  "BOOKED",
  "CANCELLED",
  "ATTENDED",
  "NO_SHOW",
]);

export const contentKind = pgEnum("content_kind", [
  "FILE", // arquivo para baixar (e-book)
  "DEVOTIONAL", // mensagem devocional
  "BOOK_TIP", // indicação de livro
  "LESSON_LINK", // gravação/material de aula
  "ANNOUNCEMENT",
]);

export const noteKind = pgEnum("note_kind", ["NOTE", "EXERCISE"]);
export const noteVisibility = pgEnum("note_visibility", [
  "CLIENT_VISIBLE", // aparece para a pessoa no app
  "STAFF_ONLY", // anotação clínica privada
]);

export const notificationKind = pgEnum("notification_kind", [
  "EVENT_REMINDER",
  "ACCESS_GRANTED",
  "ACCESS_EXPIRING",
  "ACCESS_EXPIRED",
  "PAYMENT_CONFIRMED",
  "PAYMENT_PENDING",
  "BROADCAST", // comunicado da equipe
  "SCHEDULE", // aviso de agenda: aula, call, lançamento (foco principal, não-venda)
  "UPSELL", // opcional/desligado por padrão: cliente prefere não vender via push
]);
