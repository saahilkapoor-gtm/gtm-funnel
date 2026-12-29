import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leadsRouter from "./leads";
import postsRouter from "./posts";
import outreachRouter from "./outreach";
import campaignsRouter from "./campaigns";
import affiliatesRouter from "./affiliates";
import activitiesRouter from "./activities";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leadsRouter);
router.use(postsRouter);
router.use(outreachRouter);
router.use(campaignsRouter);
router.use(affiliatesRouter);
router.use(activitiesRouter);
router.use(dashboardRouter);

export default router;
