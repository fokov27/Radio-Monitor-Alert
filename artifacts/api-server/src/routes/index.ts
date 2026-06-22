import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scanradRouter from "./scanrad";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scanradRouter);

export default router;
