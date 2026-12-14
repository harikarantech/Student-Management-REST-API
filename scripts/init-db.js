// Applies database/schema.sql using the credentials in .env.
// Usage: npm run db:init
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { dbConfig } from "../src/config/db.js";

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "database", "schema.sql");

try {
  const sql = await readFile(schemaPath, "utf8");
  const connection = await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    allowPublicKeyRetrieval: dbConfig.allowPublicKeyRetrieval,
    multipleStatements: true,
  });
  await connection.query(sql);
  await connection.end();
  console.log("Database and students table are ready (database/schema.sql applied).");
} catch (err) {
  console.error(`Could not apply schema: ${err.code ?? ""} ${err.message}`);
  console.error("Check that MySQL is running and DB_USER / DB_PASSWORD in .env are correct.");
  process.exit(1);
}
