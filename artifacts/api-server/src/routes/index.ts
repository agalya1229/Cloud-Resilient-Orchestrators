import { Router, type IRouter } from "express";
import healthRouter from "./health";
import orchestrateRouter from "./orchestrate";

const router: IRouter = Router();

router.use(healthRouter);
router.use(orchestrateRouter);

export default router;
