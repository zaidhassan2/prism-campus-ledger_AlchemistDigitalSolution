import { Router } from "express";
import { vouchersController } from "./controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { listVouchersSchema, voucherParamsSchema, generateVouchersSchema } from "./schema.js";

const router = Router();

router.use(authenticate);

router.get("/months", vouchersController.months);
router.get("/", validate(listVouchersSchema), vouchersController.list);
router.post("/generate/preview", validate(generateVouchersSchema), vouchersController.preview);
router.post("/generate", validate(generateVouchersSchema), vouchersController.generate);
router.get("/:id", validate(voucherParamsSchema), vouchersController.getById);

export default router;
