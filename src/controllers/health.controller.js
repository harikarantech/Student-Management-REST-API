import { checkDatabase } from "../config/db.js";

export async function getHealth(req, res) {
  try {
    await checkDatabase();
    res.status(200).json({ success: true, status: "ok", database: "connected" });
  } catch (err) {
    console.error(`[health] database check failed: ${err.code ?? err.message}`);
    res.status(503).json({ success: false, status: "degraded", database: "disconnected" });
  }
}
