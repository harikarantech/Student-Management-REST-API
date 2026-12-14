import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { ApiError } from "../src/utils/ApiError.js";

function run(err) {
  const res = {
    headersSent: false,
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
  const originalError = console.error;
  console.error = () => {};
  try { errorHandler(err, { method: "GET", originalUrl: "/x" }, res, () => {}); }
  finally { console.error = originalError; }
  return res;
}

describe("errorHandler", () => {
  it("returns ApiError status, message and field errors", () => {
    const res = run(new ApiError(409, "Student already exists", [{ field: "email", message: "dup" }]));
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.errors[0].field, "email");
  });

  it("maps malformed JSON to 400", () => {
    const res = run(Object.assign(new Error("bad"), { type: "entity.parse.failed" }));
    assert.equal(res.statusCode, 400);
  });

  it("maps connection failures to 503 without leaking details", () => {
    const res = run(Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:3306 password=secret"), { code: "ECONNREFUSED" }));
    assert.equal(res.statusCode, 503);
    assert.ok(!JSON.stringify(res.body).includes("secret"));
    assert.ok(!JSON.stringify(res.body).includes("127.0.0.1"));
  });

  it("hides internals for unexpected errors", () => {
    const res = run(new Error("SELECT * FROM students exploded"));
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, "Internal server error");
    assert.equal(res.body.stack, undefined);
  });
});
