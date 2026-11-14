import { Router } from "express";
import { authController } from "./controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { authLimiter } from "../../middleware/rateLimit.js";
import { loginSchema, changePasswordSchema, forgotPasswordSchema } from "./schema.js";

const router = Router();

router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/logout", authenticate, authController.logout);
router.get("/me", authenticate, authController.getMe);
router.post(
  "/change-password",
  authenticate,
  authLimiter,
  validate(changePasswordSchema),
  authController.changePassword,
);
router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);

export default router;
