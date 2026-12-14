import "dotenv/config";
import app from "./app.js";
import { checkDatabase, dbConfig, pool } from "./config/db.js";

const PORT = Number(process.env.PORT) || 5000;

async function verifyDatabase() {
  try {
    await checkDatabase();
    console.log(`[db] connected to MySQL database "${dbConfig.database}" at ${dbConfig.host}:${dbConfig.port}`);
  } catch (err) {
    console.error(
      `[db] could not connect to MySQL at ${dbConfig.host}:${dbConfig.port} (${err.code ?? err.message}).\n` +
        `     Check that MySQL is running, that database/schema.sql has been applied,\n` +
        `     and that DB_* values in .env are correct. The server will keep running;\n` +
        `     API calls that need the database will return 503 until it is reachable.`
    );
  }
}

const server = app.listen(PORT, () => {
  console.log(`[server] Student Management API listening on http://localhost:${PORT}`);
  verifyDatabase();
});

server.on("error", (err) => {
  console.error(`[server] failed to start: ${err.code === "EADDRINUSE" ? `port ${PORT} is already in use` : err.message}`);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`\n[server] ${signal} received, shutting down`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
