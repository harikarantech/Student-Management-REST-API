import { ApiError } from "../utils/ApiError.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?\d{10,15}$/;
const MAX_MYSQL_UNSIGNED_INT = 4294967295;

function asTrimmedString(value) {
  if (value === undefined || value === null) return "";
  return typeof value === "string" ? value.trim() : value;
}

/**
 * Validate a student payload. Returns { data, errors }.
 * `data` holds trimmed, normalized values ready for the database.
 */
export function validateStudentPayload(body) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { data: null, errors: [{ field: "body", message: "Request body must be a JSON object." }] };
  }

  const studentId = asTrimmedString(body.studentId);
  const fullName = asTrimmedString(body.fullName);
  const email = asTrimmedString(body.email);
  const phoneRaw = asTrimmedString(body.phone);
  const course = asTrimmedString(body.course);
  const yearRaw = typeof body.year === "number" ? String(body.year) : asTrimmedString(body.year);

  if (typeof studentId !== "string" || !studentId) add("studentId", "studentId is required.");
  else if (studentId.length > 20) add("studentId", "studentId must be 20 characters or fewer.");

  if (typeof fullName !== "string" || !fullName) add("fullName", "fullName is required.");
  else if (fullName.length < 2 || fullName.length > 100) add("fullName", "fullName must be 2 to 100 characters.");

  if (typeof email !== "string" || !email) add("email", "email is required.");
  else if (email.length > 150) add("email", "email must be 150 characters or fewer.");
  else if (!EMAIL_PATTERN.test(email)) add("email", "email must be a valid email address.");

  let phone = null;
  if (phoneRaw !== "") {
    if (typeof phoneRaw !== "string") add("phone", "phone must be text.");
    else if (phoneRaw.length > 20) add("phone", "phone must be 20 characters or fewer.");
    else if (!PHONE_PATTERN.test(phoneRaw.replace(/[\s\-().]/g, ""))) {
      add("phone", "phone must contain 10 to 15 digits, with an optional leading +.");
    } else phone = phoneRaw;
  }

  if (typeof course !== "string" || !course) add("course", "course is required.");
  else if (course.length > 100) add("course", "course must be 100 characters or fewer.");

  let year = null;
  if (!yearRaw) add("year", "year is required.");
  else if (!/^[1-4]$/.test(yearRaw)) add("year", "year must be 1, 2, 3, or 4.");
  else year = Number(yearRaw);

  if (errors.length) return { data: null, errors };

  return {
    data: { studentId, fullName, email: email.toLowerCase(), phone, course, year },
    errors: [],
  };
}

/** Express middleware: rejects invalid bodies with 400 before any database access. */
export function validateStudent(req, res, next) {
  const { data, errors } = validateStudentPayload(req.body);
  if (errors.length) return next(new ApiError(400, "Validation failed", errors));
  req.validatedBody = data;
  next();
}

/** Express middleware: ensures :id is a positive integer. */
export function validateStudentIdParam(req, res, next) {
  const raw = req.params.id;
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || id < 1 || id > MAX_MYSQL_UNSIGNED_INT) {
    return next(
      new ApiError(400, "Validation failed", [{ field: "id", message: "id must be a positive whole number." }])
    );
  }
  req.studentIdParam = id;
  next();
}
