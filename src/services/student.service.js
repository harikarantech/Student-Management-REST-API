import * as Student from "../models/student.model.js";
import { ApiError } from "../utils/ApiError.js";

const DUPLICATE_EMAIL = { field: "email", message: "This email is already registered." };
const DUPLICATE_STUDENT_ID = { field: "studentId", message: "This student ID is already registered." };

function duplicateError(errors) {
  return new ApiError(409, "Student already exists", errors);
}

/** Map a MySQL duplicate-key error (race condition fallback) to a 409. */
function fromDuplicateKey(err) {
  const text = `${err.sqlMessage ?? err.message ?? ""}`;
  if (text.includes("uq_students_email")) return duplicateError([DUPLICATE_EMAIL]);
  if (text.includes("uq_students_student_id")) return duplicateError([DUPLICATE_STUDENT_ID]);
  return duplicateError([{ field: "email", message: "A student with these details already exists." }]);
}

export async function registerStudent(data) {
  // Application-level check gives a clear message before touching the unique index.
  const errors = [];
  if (await Student.findByEmail(data.email)) errors.push(DUPLICATE_EMAIL);
  if (await Student.findByStudentId(data.studentId)) errors.push(DUPLICATE_STUDENT_ID);
  if (errors.length) throw duplicateError(errors);

  try {
    const id = await Student.insert(data);
    return await Student.findById(id);
  } catch (err) {
    // The database unique indexes are the final guard if two requests race.
    if (err.code === "ER_DUP_ENTRY") throw fromDuplicateKey(err);
    throw err;
  }
}

export function listStudents() {
  return Student.findAll();
}

export async function getStudent(id) {
  const student = await Student.findById(id);
  if (!student) throw new ApiError(404, `Student with id ${id} was not found`);
  return student;
}
