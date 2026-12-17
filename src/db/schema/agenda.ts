import {
  pgTable, uuid, text, integer, timestamp, boolean, time, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { products } from "./catalog";
import { eventType, eventStatus, participantStatus } from "./enums";

/**
 * Agenda unificada: TODA coisa com hora marcada (sessão 1:1, encontro de grupo,
 * call de liberação, bloqueio pessoal) é um `calendar_event`. O Google Calendar do
 * Domingues é espelho (sync bidirecional), e o banco é a fonte para o app.
 */
export const calendarEvents = pgTable(
  "calendar_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: eventType("type").notNull(),
    status: eventStatus("status").notNull().default("SCHEDULED"),
    /** null para BLOCK e para calls de liberação sem produto ainda. */
    productId: uuid("product_id").references(() => products.id),
    title: text("title").notNull(),
    description: text("description"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    /** Vagas (grupos). null = 1:1 (1 participante). */
    capacity: integer("capacity"),
    meetingUrl: text("meeting_url"),
    /** Professor convidado / anfitrião, quando não é o Domingues (estudo bíblico). */
    hostName: text("host_name"),
    cohortId: uuid("cohort_id"),
    /** Se é uma call de liberação de produto fechado. */
    isAccessCall: boolean("is_access_call").notNull().default(false),
    googleEventId: text("google_event_id"),
    googleEtag: text("google_etag"),
    /** Série recorrente (estudo bíblico semanal etc.). */
    recurrenceGroupId: uuid("recurrence_group_id"),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("calendar_events_time_idx").on(t.startsAt, t.endsAt),
    index("calendar_events_gcal_idx").on(t.googleEventId),
  ],
);

export const eventParticipants = pgTable(
  "event_participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id").notNull().references(() => calendarEvents.id),
    userId: uuid("user_id").notNull().references(() => users.id),
    /** Entitlement que "pagou" por esta vaga/sessão (consome crédito, se houver). */
    entitlementId: uuid("entitlement_id"),
    status: participantStatus("status").notNull().default("BOOKED"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("event_participants_idx").on(t.eventId, t.userId)],
);

/**
 * Janelas em que o Domingues atende, por produto (ex.: terça 14-18h para terapia).
 * Os horários livres exibidos = regras − eventos existentes − bloqueios do Google.
 */
export const availabilityRules = pgTable("availability_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id),
  weekday: integer("weekday").notNull(), // 0=dom ... 6=sáb
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  slotMinutes: integer("slot_minutes"), // default = products.defaultDurationMin
  active: boolean("active").notNull().default(true),
});

/** Conexão OAuth única com a Google Agenda do Domingues. */
export const googleCalendarConnection = pgTable("google_calendar_connection", {
  id: uuid("id").primaryKey().defaultRandom(),
  calendarId: text("calendar_id").notNull().default("primary"),
  /** Refresh token CRIPTOGRAFADO em repouso (AES-GCM, chave em env). */
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  syncToken: text("sync_token"),
  watchChannelId: text("watch_channel_id"),
  watchExpiresAt: timestamp("watch_expires_at", { withTimezone: true }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
});
