import { Router, type IRouter } from "express";
import { db, leadsTable, activitiesTable } from "@workspace/db";
import { eq, gte } from "drizzle-orm";
import {
  CreateLeadBody,
  UpdateLeadBody,
  GetLeadParams,
  UpdateLeadParams,
  DeleteLeadParams,
  ListLeadsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leads", async (req, res) => {
  const query = ListLeadsQueryParams.parse(req.query);
  let rows = await db.select().from(leadsTable).orderBy(leadsTable.createdAt);
  if (query.stage) rows = rows.filter((r) => r.stage === query.stage);
  if (query.icpMin !== undefined) rows = rows.filter((r) => r.icpScore >= Number(query.icpMin));
  res.json(rows.map(serializeLead));
});

router.get("/leads/icp-qualified", async (_req, res) => {
  const rows = await db.select().from(leadsTable).where(gte(leadsTable.icpScore, 70)).orderBy(leadsTable.icpScore);
  res.json(rows.map(serializeLead));
});

router.get("/leads/:id", async (req, res) => {
  const { id } = GetLeadParams.parse(req.params);
  const [row] = await db.select().from(leadsTable).where(eq(leadsTable.id, id));
  if (!row) return res.status(404).json({ error: "Not found" });
  return res.json(serializeLead(row));
});

router.post("/leads", async (req, res) => {
  const body = CreateLeadBody.parse(req.body);
  const [row] = await db.insert(leadsTable).values({
    ...body,
    stage: body.stage ?? "new",
    icpScore: body.icpScore ?? 50,
    updatedAt: new Date(),
  }).returning();
  await db.insert(activitiesTable).values({
    type: "lead_created",
    entityType: "lead",
    entityId: row.id,
    description: `New lead ${row.name} from ${row.company} added`,
  });
  res.status(201).json(serializeLead(row));
});

router.put("/leads/:id", async (req, res) => {
  const { id } = UpdateLeadParams.parse(req.params);
  const body = UpdateLeadBody.parse(req.body);
  const [row] = await db
    .update(leadsTable)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(leadsTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  await db.insert(activitiesTable).values({
    type: "lead_updated",
    entityType: "lead",
    entityId: row.id,
    description: `Lead ${row.name} updated`,
  });
  return res.json(serializeLead(row));
});

router.delete("/leads/:id", async (req, res) => {
  const { id } = DeleteLeadParams.parse(req.params);
  await db.delete(leadsTable).where(eq(leadsTable.id, id));
  res.status(204).send();
});

function serializeLead(r: typeof leadsTable.$inferSelect) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    linkedinUrl: r.linkedinUrl ?? null,
    company: r.company,
    title: r.title,
    stage: r.stage,
    icpScore: r.icpScore,
    source: r.source,
    notes: r.notes ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export default router;
