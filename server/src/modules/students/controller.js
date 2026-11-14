import { studentsService } from "./service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const studentsController = {
  list: asyncHandler(async (req, res) => {
    const { students, total, page, limit } = await studentsService.listStudents(req.query);
    res.status(200).json({
      success: true,
      data: students,
      meta: {
        page,
        limit,
        total,
      },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const student = await studentsService.getStudentById(req.params.id);
    res.status(200).json({
      success: true,
      data: student,
    });
  }),

  create: asyncHandler(async (req, res) => {
    const student = await studentsService.saveStudent(req.body);
    res.status(201).json({
      success: true,
      data: student,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const student = await studentsService.saveStudent({
      ...req.body,
      id: req.params.id,
    });
    res.status(200).json({
      success: true,
      data: student,
    });
  }),

  delete: asyncHandler(async (req, res) => {
    const result = await studentsService.deleteStudent(req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),
};
