import { Router } from "express";
import { dashboardController } from "./controller.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

router.get("/summary", dashboardController.summary);
router.get("/reports", dashboardController.reports);

export default router;
