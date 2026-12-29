import { Router, type IRouter } from "express";
import { db, affiliatesTable, activitiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateAffiliateBody, UpdateAffiliateBody, UpdateAffiliateParams } from "@workspace/api-zod";

const router: IRouter = Router();

const generateCode = (name: string) =>
  name.toUpperCase().replace(/\s+/g, "").slice(0, 6) + Math.floor(1000 + Math.random() * 9000);

router.get("/affiliates/summary", async (_req, res) => {
  const all = await db.select().from(affiliatesTable).orderBy(desc(affiliatesTable.totalEarned));
  const active = all.filter((r) => r.status === "active");
  const totalRevenue = all.reduce((s, r) => s + r.totalEarned, 0);
  const avgShare = all.length > 0 ? +(all.reduce((s, r) => s + r.revenueShare, 0) / all.length).toFixed(1) : 0;
  res.json({
    totalAffiliates: all.length,
    activeAffiliates: active.length,
    totalRevenue,
    totalPaidOut: totalRevenue * 0.8,
    avgRevenueShare: avgShare,
    topAffiliates: all.slice(0, 5).map(serializeAffiliate),
  });
});

router.get("/affiliates", async (_req, res) => {
  const rows = await db.select().from(affiliatesTable).orderBy(affiliatesTable.joinedAt);
  res.json(rows.map(serializeAffiliate));
});

router.post("/affiliates", async (req, res) => {
  const body = CreateAffiliateBody.parse(req.body);
  const [row] = await db.insert(affiliatesTable).values({
    name: body.name,
    email: body.email,
    revenueShare: body.revenueShare ?? 20,
    status: body.status ?? "pending",
    referralCode: generateCode(body.name),
    lifetimePayout: body.lifetimePayout ?? false,
  }).returning();
  await db.insert(activitiesTable).values({
    type: "affiliate_joined",
    entityType: "affiliate",
    entityId: row.id,
    description: `${row.name} joined the affiliate program`,
  });
  res.status(201).json(serializeAffiliate(row));
});

router.put("/affiliates/:id", async (req, res) => {
  const { id } = UpdateAffiliateParams.parse(req.params);
  const body = UpdateAffiliateBody.parse(req.body);
  const [row] = await db
    .update(affiliatesTable)
    .set(body)
    .where(eq(affiliatesTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  return res.json(serializeAffiliate(row));
});

function serializeAffiliate(r: typeof affiliatesTable.$inferSelect) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    revenueShare: r.revenueShare,
    totalEarned: r.totalEarned,
    status: r.status,
    referralCode: r.referralCode,
    referrals: r.referrals,
    lifetimePayout: r.lifetimePayout,
    joinedAt: r.joinedAt.toISOString(),
  };
}

export default router;
