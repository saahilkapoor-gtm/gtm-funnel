import { Router, type IRouter } from "express";
import { db, postsTable, activitiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreatePostBody,
  UpdatePostBody,
  UpdatePostParams,
  DeletePostParams,
  ListPostsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/posts", async (req, res) => {
  const query = ListPostsQueryParams.parse(req.query);
  let rows = await db.select().from(postsTable).orderBy(postsTable.createdAt);
  if (query.status) rows = rows.filter((r) => r.status === query.status);
  res.json(rows.map(serializePost));
});

router.post("/posts", async (req, res) => {
  const body = CreatePostBody.parse(req.body);
  const [row] = await db.insert(postsTable).values({
    content: body.content,
    platform: body.platform ?? "linkedin",
    status: body.status ?? "draft",
    funnelStage: body.funnelStage,
    scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
  }).returning();
  if (row.status === "published") {
    await db.insert(activitiesTable).values({
      type: "post_published",
      entityType: "post",
      entityId: row.id,
      description: `Post published on ${row.platform}`,
    });
  }
  res.status(201).json(serializePost(row));
});

router.put("/posts/:id", async (req, res) => {
  const { id } = UpdatePostParams.parse(req.params);
  const body = UpdatePostBody.parse(req.body);
  const updateData: Record<string, unknown> = { ...body };
  if (body.scheduledAt) updateData.scheduledAt = new Date(body.scheduledAt as unknown as string);
  if (body.publishedAt) updateData.publishedAt = new Date(body.publishedAt as unknown as string);
  const [row] = await db
    .update(postsTable)
    .set(updateData)
    .where(eq(postsTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  if (row.status === "published") {
    await db.insert(activitiesTable).values({
      type: "post_published",
      entityType: "post",
      entityId: row.id,
      description: `Post published on ${row.platform}`,
    });
  }
  return res.json(serializePost(row));
});

router.delete("/posts/:id", async (req, res) => {
  const { id } = DeletePostParams.parse(req.params);
  await db.delete(postsTable).where(eq(postsTable.id, id));
  res.status(204).send();
});

function serializePost(r: typeof postsTable.$inferSelect) {
  return {
    id: r.id,
    content: r.content,
    platform: r.platform,
    status: r.status,
    funnelStage: r.funnelStage,
    scheduledAt: r.scheduledAt?.toISOString() ?? null,
    publishedAt: r.publishedAt?.toISOString() ?? null,
    views: r.views,
    likes: r.likes,
    comments: r.comments,
    shares: r.shares,
    engagementRate: r.engagementRate,
    createdAt: r.createdAt.toISOString(),
  };
}

export default router;
