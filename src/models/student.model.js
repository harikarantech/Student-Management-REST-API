import { pool } from "../config/db.js";

// Data-access layer: the only place SQL lives. Every query is parameterized.

const COLUMNS = `id, student_id, full_name, email, phone, course, year, created_at, updated_at`;

function toStudent(row) {
  return {
    id: row.id,
    studentId: row.student_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    course: row.course,
    year: row.year,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function insert({ studentId, fullName, email, phone, course, year }) {
  const [result] = await pool.execute(
    `INSERT INTO students (student_id, full_name, email, phone, course, year)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [studentId, fullName, email, phone, course, year]
  );
  return result.insertId;
}

export async function findAll() {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM students ORDER BY id DESC`);
  return rows.map(toStudent);
}

export async function findById(id) {
  const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM students WHERE id = ?`, [id]);
  return rows.length ? toStudent(rows[0]) : null;
}

export async function findByEmail(email) {
  const [rows] = await pool.execute(`SELECT id FROM students WHERE email = ? LIMIT 1`, [email]);
  return rows.length > 0;
}

export async function findByStudentId(studentId) {
  const [rows] = await pool.execute(`SELECT id FROM students WHERE student_id = ? LIMIT 1`, [studentId]);
  return rows.length > 0;
}
