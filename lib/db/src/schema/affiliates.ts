import { pgTable, serial, text, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const affiliatesTable = pgTable("affiliates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  revenueShare: real("revenue_share").notNull().default(20),
  totalEarned: real("total_earned").notNull().default(0),
  status: text("status").notNull().default("pending"),
  referralCode: text("referral_code").notNull(),
  referrals: integer("referrals").notNull().default(0),
  lifetimePayout: boolean("lifetime_payout").notNull().default(false),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const insertAffiliateSchema = createInsertSchema(affiliatesTable).omit({ id: true, joinedAt: true });
export type InsertAffiliate = z.infer<typeof insertAffiliateSchema>;
export type Affiliate = typeof affiliatesTable.$inferSelect;
