import { paymentsService } from "./service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const paymentsController = {
  create: asyncHandler(async (req, res) => {
    const payment = await paymentsService.recordPayment(req.body, req.user?.id);
    res.status(201).json({
      success: true,
      data: payment,
    });
  }),

  list: asyncHandler(async (req, res) => {
    const { payments, total, page, limit } = await paymentsService.listPayments(req.query);
    res.status(200).json({
      success: true,
      data: payments,
      meta: {
        page,
        limit,
        total,
      },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const payment = await paymentsService.getPaymentById(req.params.id);
    res.status(200).json({
      success: true,
      data: payment,
    });
  }),
};
