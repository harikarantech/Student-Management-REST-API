import { Router } from "express";
import { createStudent, getStudentById, getStudents } from "../controllers/student.controller.js";
import { validateStudent, validateStudentIdParam } from "../middleware/validateStudent.js";

const router = Router();

router.post("/", validateStudent, createStudent);
router.get("/", getStudents);
router.get("/:id", validateStudentIdParam, getStudentById);

export default router;
