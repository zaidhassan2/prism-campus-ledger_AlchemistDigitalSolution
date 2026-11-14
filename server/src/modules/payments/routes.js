import { Router } from "express";
import { paymentsController } from "./controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { createPaymentSchema, listPaymentsSchema, paymentParamsSchema } from "./schema.js";

const router = Router();

router.use(authenticate);

router.post("/", validate(createPaymentSchema), paymentsController.create);
router.get("/", validate(listPaymentsSchema), paymentsController.list);
router.get("/:id", validate(paymentParamsSchema), paymentsController.getById);

export default router;
