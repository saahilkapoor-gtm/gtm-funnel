import { pgTable, serial, text, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const campaignsTable = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  status: text("status").notNull().default("draft"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  totalSent: integer("total_sent").notNull().default(0),
  replies: integer("replies").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  budget: real("budget"),
  spend: real("spend").notNull().default(0),
  replyRate: real("reply_rate").notNull().default(0),
  conversionRate: real("conversion_rate").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCampaignSchema = createInsertSchema(campaignsTable).omit({ id: true, createdAt: true });
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaignsTable.$inferSelect;
