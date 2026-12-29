import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { leadsTable } from "./leads";

export const outreachTable = pgTable("outreach", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull().references(() => leadsTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  messageContent: text("message_content").notNull(),
  aiGenerated: boolean("ai_generated").notNull().default(false),
  status: text("status").notNull().default("pending"),
  sentAt: timestamp("sent_at"),
  repliedAt: timestamp("replied_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOutreachSchema = createInsertSchema(outreachTable).omit({ id: true, createdAt: true });
export type InsertOutreach = z.infer<typeof insertOutreachSchema>;
export type Outreach = typeof outreachTable.$inferSelect;
