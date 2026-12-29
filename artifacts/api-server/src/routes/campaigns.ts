import { Router, type IRouter } from "express";
import { db, campaignsTable, activitiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateCampaignBody,
  UpdateCampaignBody,
  UpdateCampaignParams,
  DeleteCampaignParams,
  ListCampaignsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/campaigns/performance", async (_req, res) => {
  const all = await db.select().from(campaignsTable);
  const totalSent = all.reduce((s, r) => s + r.totalSent, 0);
  const totalReplies = all.reduce((s, r) => s + r.replies, 0);
  const totalConversions = all.reduce((s, r) => s + r.conversions, 0);
  const avgReplyRate = all.length > 0 ? +(all.reduce((s, r) => s + r.replyRate, 0) / all.length).toFixed(1) : 0;
  const avgConversionRate = all.length > 0 ? +(all.reduce((s, r) => s + r.conversionRate, 0) / all.length).toFixed(1) : 0;
  const totalSpend = all.reduce((s, r) => s + r.spend, 0);

  const types = ["cold_email", "newsletter", "ads"];
  const byType = types.map((type) => {
    const group = all.filter((r) => r.type === type);
    return {
      type,
      count: group.length,
      totalSent: group.reduce((s, r) => s + r.totalSent, 0),
      avgReplyRate: group.length > 0 ? +(group.reduce((s, r) => s + r.replyRate, 0) / group.length).toFixed(1) : 0,
    };
  });

  res.json({ totalSent, totalReplies, totalConversions, avgReplyRate, avgConversionRate, totalSpend, byType });
});

router.get("/campaigns", async (req, res) => {
  const query = ListCampaignsQueryParams.parse(req.query);
  let rows = await db.select().from(campaignsTable).orderBy(campaignsTable.createdAt);
  if (query.type) rows = rows.filter((r) => r.type === query.type);
  if (query.status) rows = rows.filter((r) => r.status === query.status);
  res.json(rows.map(serializeCampaign));
});

router.post("/campaigns", async (req, res) => {
  const body = CreateCampaignBody.parse(req.body);
  const [row] = await db.insert(campaignsTable).values({
    name: body.name,
    type: body.type,
    status: body.status ?? "draft",
    startDate: body.startDate ? new Date(body.startDate) : null,
    endDate: body.endDate ? new Date(body.endDate) : null,
    budget: body.budget ?? null,
  }).returning();
  if (row.status === "active") {
    await db.insert(activitiesTable).values({
      type: "campaign_launched",
      entityType: "campaign",
      entityId: row.id,
      description: `Campaign "${row.name}" launched`,
    });
  }
  res.status(201).json(serializeCampaign(row));
});

router.put("/campaigns/:id", async (req, res) => {
  const { id } = UpdateCampaignParams.parse(req.params);
  const body = UpdateCampaignBody.parse(req.body);
  const updateData: Record<string, unknown> = { ...body };
  if (body.startDate) updateData.startDate = new Date(body.startDate as unknown as string);
  if (body.endDate) updateData.endDate = new Date(body.endDate as unknown as string);
  if (body.totalSent !== undefined && body.replies !== undefined && body.totalSent > 0) {
    updateData.replyRate = +((body.replies / body.totalSent) * 100).toFixed(1);
  }
  if (body.totalSent !== undefined && body.conversions !== undefined && body.totalSent > 0) {
    updateData.conversionRate = +((body.conversions / body.totalSent) * 100).toFixed(1);
  }
  const [row] = await db
    .update(campaignsTable)
    .set(updateData)
    .where(eq(campaignsTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  if (row.status === "active") {
    await db.insert(activitiesTable).values({
      type: "campaign_launched",
      entityType: "campaign",
      entityId: row.id,
      description: `Campaign "${row.name}" activated`,
    });
  }
  return res.json(serializeCampaign(row));
});

router.delete("/campaigns/:id", async (req, res) => {
  const { id } = DeleteCampaignParams.parse(req.params);
  await db.delete(campaignsTable).where(eq(campaignsTable.id, id));
  res.status(204).send();
});

function serializeCampaign(r: typeof campaignsTable.$inferSelect) {
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    status: r.status,
    startDate: r.startDate?.toISOString() ?? null,
    endDate: r.endDate?.toISOString() ?? null,
    totalSent: r.totalSent,
    replies: r.replies,
    conversions: r.conversions,
    budget: r.budget ?? null,
    spend: r.spend,
    replyRate: r.replyRate,
    conversionRate: r.conversionRate,
    createdAt: r.createdAt.toISOString(),
  };
}

export default router;
