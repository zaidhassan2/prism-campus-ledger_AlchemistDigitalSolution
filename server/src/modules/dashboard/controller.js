import { dashboardService } from "./service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const dashboardController = {
  summary: asyncHandler(async (req, res) => {
    const summary = await dashboardService.getSummary(req.query);
    res.status(200).json({
      success: true,
      data: summary,
    });
  }),

  reports: asyncHandler(async (req, res) => {
    const summary = await dashboardService.getReportSummary(req.query);
    res.status(200).json({
      success: true,
      data: summary,
    });
  }),
};
