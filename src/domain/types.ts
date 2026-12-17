/** Tipos de domínio puros — independentes do Drizzle, para o motor ser testável sem banco. */

export type Acquisition = "OPEN" | "GATED";
export type ExpiryPolicy = "NEVER" | "FIXED_DAYS" | "FIXED_DATE" | "PER_PERIOD";
export type Audience = "MEMBER" | "VISITOR";

export interface ProductRule {
  id: string;
  slug: string;
  acquisition: Acquisition;
  grantsMembership: boolean;
  /** Acesso a este produto libera todos os demais enquanto estiver ativo. */
  includesAllProducts?: boolean;
  expiryPolicy: ExpiryPolicy;
  expiryDays?: number | null;
  expiryDate?: Date | null;
  expiryWarningDays?: number | null;
  active: boolean;
}

export interface PriceRule {
  productId: string;
  audience: Audience;
  amountCents: number;
  maxInstallments: number;
  validFrom: Date;
  validUntil?: Date | null;
}

export type EntitlementStatus = "ACTIVE" | "EXPIRED" | "REVOKED";

export interface EntitlementRecord {
  id: string;
  userId: string;
  productId: string;
  status: EntitlementStatus;
  startsAt: Date;
  expiresAt: Date | null;
  sessionsTotal?: number | null;
  sessionsUsed?: number;
}

export type AccessRequestStatus =
  | "REQUESTED" | "CALL_SCHEDULED" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface AccessRequestRecord {
  userId: string;
  productId: string;
  status: AccessRequestStatus;
  approvalExpiresAt?: Date | null;
}
