import * as studentService from "../services/student.service.js";

// Controllers read the request, call the service, and pick the HTTP response.
// Errors are forwarded to the central error handler.

export async function createStudent(req, res, next) {
  try {
    const student = await studentService.registerStudent(req.validatedBody);
    res.status(201).json({ success: true, message: "Student registered", data: student });
  } catch (err) {
    next(err);
  }
}

export async function getStudents(req, res, next) {
  try {
    const students = await studentService.listStudents();
    res.status(200).json({ success: true, count: students.length, data: students });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req, res, next) {
  try {
    const student = await studentService.getStudent(req.studentIdParam);
    res.status(200).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
}
