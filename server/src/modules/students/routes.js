import { Router } from "express";
import { studentsController } from "./controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { listStudentsSchema, studentParamsSchema, studentInputSchema } from "./schema.js";

const router = Router();

router.use(authenticate);

router.get("/", validate(listStudentsSchema), studentsController.list);
router.get("/:id", validate(studentParamsSchema), studentsController.getById);
router.post("/", validate(studentInputSchema), studentsController.create);
router.put("/:id", validate(studentInputSchema), studentsController.update);
router.delete("/:id", validate(studentParamsSchema), studentsController.delete);

export default router;
