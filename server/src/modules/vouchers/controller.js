import { vouchersService } from "./service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const vouchersController = {
  list: asyncHandler(async (req, res) => {
    const { vouchers, total, page, limit } = await vouchersService.listVouchers(req.query);
    res.status(200).json({
      success: true,
      data: vouchers,
      meta: {
        page,
        limit,
        total,
      },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const voucher = await vouchersService.getVoucherById(req.params.id);
    res.status(200).json({
      success: true,
      data: voucher,
    });
  }),

  preview: asyncHandler(async (req, res) => {
    const result = await vouchersService.previewGeneration(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  generate: asyncHandler(async (req, res) => {
    const result = await vouchersService.generateMonthlyVouchers(req.body);
    res.status(201).json({
      success: true,
      data: result,
    });
  }),

  months: asyncHandler(async (req, res) => {
    const result = await vouchersService.getMonths();
    res.status(200).json({
      success: true,
      data: result,
    });
  }),
};
