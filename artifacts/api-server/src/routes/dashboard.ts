import { Router, type IRouter } from "express";
import { db, leadsTable, outreachTable, campaignsTable, affiliatesTable, postsTable } from "@workspace/db";
import { gte, eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res) => {
  const [leads, outreach, campaigns, affiliates, posts] = await Promise.all([
    db.select().from(leadsTable),
    db.select().from(outreachTable),
    db.select().from(campaignsTable),
    db.select().from(affiliatesTable),
    db.select().from(postsTable),
  ]);

  const icpQualified = leads.filter((l) => l.icpScore >= 70).length;
  const outreachSent = outreach.filter((o) => o.status !== "pending").length;
  const replied = outreach.filter((o) => ["replied", "positive", "negative"].includes(o.status)).length;
  const replyRate = outreachSent > 0 ? +(replied / outreachSent * 100).toFixed(1) : 0;
  const positiveReplies = outreach.filter((o) => o.status === "positive").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const totalRevenue = affiliates.reduce((s, a) => s + a.totalEarned, 0);
  const affiliateRevenue = affiliates.reduce((s, a) => s + a.totalEarned * (a.revenueShare / 100), 0);
  const postsPublished = posts.filter((p) => p.status === "published").length;
  const publishedPosts = posts.filter((p) => p.status === "published");
  const avgEngagement = publishedPosts.length > 0
    ? +(publishedPosts.reduce((s, p) => s + p.engagementRate, 0) / publishedPosts.length).toFixed(2)
    : 0;

  res.json({
    totalLeads: leads.length,
    icpQualified,
    outreachSent,
    replyRate,
    positiveReplies,
    activeCampaigns,
    totalRevenue,
    affiliateRevenue,
    postsPublished,
    avgEngagement,
  });
});

router.get("/dashboard/funnel-stages", async (_req, res) => {
  const leads = await db.select().from(leadsTable);
  const total = leads.length || 1;

  const stageConfig = [
    { stage: "new", label: "1. Content Machine" },
    { stage: "contacted", label: "2. Signal-Based Outbound" },
    { stage: "replied", label: "3. Personalized Outreach" },
    { stage: "qualified", label: "4. Lead Capture" },
    { stage: "converted", label: "5. Email Outbound" },
    { stage: "lost", label: "Churned" },
  ];

  const stageCounts = stageConfig.map(({ stage, label }) => {
    const count = leads.filter((l) => l.stage === stage).length;
    return {
      stage,
      label,
      count,
      conversionRate: +(count / total * 100).toFixed(1),
    };
  });

  res.json(stageCounts);
});

export default router;
