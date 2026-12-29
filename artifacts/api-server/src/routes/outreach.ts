import { Router, type IRouter } from "express";
import { db, outreachTable, leadsTable, activitiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateOutreachBody,
  UpdateOutreachBody,
  UpdateOutreachParams,
  ListOutreachQueryParams,
  GenerateOutreachMessageBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/outreach/stats", async (_req, res) => {
  const all = await db.select().from(outreachTable);
  const totalSent = all.filter((r) => r.status !== "pending").length;
  const replied = all.filter((r) => ["replied", "positive", "negative"].includes(r.status)).length;
  const positiveReplies = all.filter((r) => r.status === "positive").length;
  const linkedinSent = all.filter((r) => r.type === "linkedin" && r.status !== "pending").length;
  const emailSent = all.filter((r) => r.type === "email" && r.status !== "pending").length;
  res.json({
    totalSent,
    replied,
    replyRate: totalSent > 0 ? +(replied / totalSent * 100).toFixed(1) : 0,
    positiveReplies,
    positiveRate: replied > 0 ? +(positiveReplies / replied * 100).toFixed(1) : 0,
    linkedinSent,
    emailSent,
  });
});

router.post("/outreach/generate-message", async (req, res) => {
  const body = GenerateOutreachMessageBody.parse(req.body);
  const { leadName, leadTitle, company, type, context } = body;

  const templates: Record<string, string[]> = {
    linkedin: [
      `Hi ${leadName}, I noticed your work at ${company} as ${leadTitle} — really impressive. I'd love to connect and explore if there's a potential fit for what we're building. Would you be open to a quick chat?`,
      `Hey ${leadName}, I came across your profile and was impressed by what you're doing at ${company}. Given your role as ${leadTitle}, I think there might be a strong overlap with what we're solving. Mind if I share a quick overview?`,
      `${leadName}, your journey at ${company} caught my attention. As ${leadTitle}, you'd probably resonate with what we've built. Happy to share specifics — no pitch, just a conversation.`,
    ],
    email: [
      `Subject: Quick question for you, ${leadName}\n\nHi ${leadName},\n\nI've been following ${company}'s work and think what you're doing as ${leadTitle} is genuinely exciting. I wanted to reach out directly because I think we might be able to help.\n\nWould you be open to a 15-minute call this week?\n\nBest,`,
      `Subject: ${company} + [Your Company] — worth a conversation?\n\nHi ${leadName},\n\nI saw your work at ${company} and noticed some strong alignment with what we're building for ${leadTitle}s in your space. Rather than sending a long pitch, I'd love to just ask: what's your biggest challenge right now?\n\nOpen to a quick call?\n\nBest,`,
    ],
  };

  const pool = templates[type] ?? templates["linkedin"];
  const idx = Math.floor(Math.random() * pool.length);
  const message = context ? `${pool[idx]}\n\nContext: ${context}` : pool[idx];

  const subject = type === "email" ? message.split("\n")[0]?.replace("Subject: ", "") ?? null : null;
  const finalMessage = type === "email" ? message.split("\n").slice(2).join("\n") : message;

  res.json({ message: finalMessage, subject });
});

router.get("/outreach", async (req, res) => {
  const query = ListOutreachQueryParams.parse(req.query);
  const rows = await db
    .select({ outreach: outreachTable, lead: leadsTable })
    .from(outreachTable)
    .leftJoin(leadsTable, eq(outreachTable.leadId, leadsTable.id))
    .orderBy(outreachTable.createdAt);

  let filtered = rows;
  if (query.status) filtered = filtered.filter((r) => r.outreach.status === query.status);
  if (query.leadId) filtered = filtered.filter((r) => r.outreach.leadId === Number(query.leadId));

  res.json(filtered.map(({ outreach: o, lead }) => serializeOutreach(o, lead?.name ?? "Unknown")));
});

router.post("/outreach", async (req, res) => {
  const body = CreateOutreachBody.parse(req.body);
  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, body.leadId));
  const [row] = await db.insert(outreachTable).values({
    ...body,
    aiGenerated: body.aiGenerated ?? false,
    status: body.status ?? "pending",
  }).returning();
  await db.insert(activitiesTable).values({
    type: "outreach_sent",
    entityType: "outreach",
    entityId: row.id,
    description: `Outreach sent to ${lead?.name ?? "lead"} via ${row.type}`,
  });
  res.status(201).json(serializeOutreach(row, lead?.name ?? "Unknown"));
});

router.put("/outreach/:id", async (req, res) => {
  const { id } = UpdateOutreachParams.parse(req.params);
  const body = UpdateOutreachBody.parse(req.body);
  const updateData: Record<string, unknown> = { ...body };
  if (body.sentAt) updateData.sentAt = new Date(body.sentAt as unknown as string);
  if (body.repliedAt) updateData.repliedAt = new Date(body.repliedAt as unknown as string);
  const [row] = await db
    .update(outreachTable)
    .set(updateData)
    .where(eq(outreachTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  if (body.status === "replied" || body.status === "positive") {
    const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, row.leadId));
    await db.insert(activitiesTable).values({
      type: "reply_received",
      entityType: "outreach",
      entityId: row.id,
      description: `${body.status === "positive" ? "Positive reply" : "Reply"} received from ${lead?.name ?? "lead"}`,
    });
  }
  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, row.leadId));
  return res.json(serializeOutreach(row, lead?.name ?? "Unknown"));
});

function serializeOutreach(o: typeof outreachTable.$inferSelect, leadName: string) {
  return {
    id: o.id,
    leadId: o.leadId,
    leadName,
    type: o.type,
    messageContent: o.messageContent,
    aiGenerated: o.aiGenerated,
    status: o.status,
    sentAt: o.sentAt?.toISOString() ?? null,
    repliedAt: o.repliedAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
  };
}

export default router;
