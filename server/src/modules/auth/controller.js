import { authService } from "./service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const authController = {
  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  logout: asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
    const result = await authService.logout(token);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  getMe: asyncHandler(async (req, res) => {
    const result = await authService.getMe(req.user);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  changePassword: asyncHandler(async (req, res) => {
    const result = await authService.changePassword(req.user, req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    const result = await authService.forgotPassword(req.body.email);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),
};
