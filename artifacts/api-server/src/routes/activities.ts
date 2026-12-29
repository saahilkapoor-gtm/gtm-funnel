import { Router, type IRouter } from "express";
import { db, activitiesTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { GetRecentActivitiesQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/activities/recent", async (req, res) => {
  const query = GetRecentActivitiesQueryParams.parse(req.query);
  const limit = query.limit ?? 20;
  const rows = await db
    .select()
    .from(activitiesTable)
    .orderBy(desc(activitiesTable.createdAt))
    .limit(Number(limit));
  res.json(
    rows.map((r) => ({
      id: r.id,
      type: r.type,
      entityType: r.entityType,
      entityId: r.entityId,
      description: r.description,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
