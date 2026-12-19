import { boolean, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod";

export const roleEnum = pgEnum("role", ["ADMIN", "AGENT"]);
export const ROLES = roleEnum.enumValues;
export type Role = (typeof ROLES)[number];

/** Officer = Better Auth user, extended with role and contact fields. */
export const officer = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  role: roleEnum().notNull().default("AGENT"),
  phone: text(),
  address: text(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => officer.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => officer.id, { onDelete: "cascade" }),
  password: text(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ROLE_LABELS: Record<Role, string> = { ADMIN: "Administrateur", AGENT: "Agent" };

export const officerInput = z.object({
  name: z.string().trim().min(1, "Nom requis").max(60),
  email: z.string().trim().email("Email invalide"),
  phone: z.string().trim().regex(/^(\d{10})?$/, "10 chiffres"),
  address: z.string().trim().max(60),
  role: z.enum(ROLES),
});
export type OfficerInput = z.infer<typeof officerInput>;

/** Creating an officer also sets the initial password. */
export const newOfficerInput = officerInput.extend({
  password: z.string().min(8, "8 caractères minimum").max(128),
});
export type NewOfficerInput = z.infer<typeof newOfficerInput>;