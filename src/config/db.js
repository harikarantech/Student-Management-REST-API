import "dotenv/config";
import mysql from "mysql2/promise";

const host = process.env.DB_HOST || "localhost";
const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(host);

export const dbConfig = {
  host,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "student_management",
  // MySQL 8 users created with caching_sha2_password need the server's RSA key on
  // non-TLS connections. That is safe on the same machine, so it is on by default
  // for localhost only. Set DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true/false to override.
  allowPublicKeyRetrieval:
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== undefined
      ? process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true"
      : isLocalHost,
};

// A pool reuses connections instead of opening one per request.
export const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10_000,
  timezone: "Z",
});

// Keep every session in UTC so created_at / updated_at are consistent.
pool.pool.on("connection", (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

/** Resolves if a simple query succeeds; rejects with the driver error otherwise. */
export async function checkDatabase() {
  await pool.query("SELECT 1");
}
