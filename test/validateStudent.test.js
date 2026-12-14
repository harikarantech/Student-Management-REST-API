import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateStudentIdParam, validateStudentPayload } from "../src/middleware/validateStudent.js";

const valid = {
  studentId: " STU-001 ",
  fullName: "  Aarav Kumar ",
  email: "  Aarav@Example.COM ",
  phone: "98765 43210",
  course: " Computer Science ",
  year: "2",
};

describe("validateStudentPayload", () => {
  it("trims values and lowercases the email", () => {
    const { data, errors } = validateStudentPayload(valid);
    assert.deepEqual(errors, []);
    assert.equal(data.studentId, "STU-001");
    assert.equal(data.fullName, "Aarav Kumar");
    assert.equal(data.email, "aarav@example.com");
    assert.equal(data.year, 2);
  });

  it("accepts a numeric year and treats phone as optional", () => {
    const { data, errors } = validateStudentPayload({ ...valid, year: 3, phone: undefined });
    assert.deepEqual(errors, []);
    assert.equal(data.year, 3);
    assert.equal(data.phone, null);
  });

  it("reports every missing required field", () => {
    const { errors } = validateStudentPayload({});
    assert.deepEqual(errors.map((e) => e.field).sort(), ["course", "email", "fullName", "studentId", "year"]);
  });

  it("rejects bad email, phone, year and over-long values", () => {
    const { errors } = validateStudentPayload({
      ...valid,
      email: "not-an-email",
      phone: "123",
      year: "7",
      fullName: "x".repeat(101),
      course: "c".repeat(101),
      studentId: "s".repeat(21),
    });
    assert.deepEqual(errors.map((e) => e.field).sort(), ["course", "email", "fullName", "phone", "studentId", "year"]);
  });

  it("rejects non-object bodies", () => {
    for (const body of [null, undefined, "text", 42, []]) {
      assert.equal(validateStudentPayload(body).errors[0].field, "body");
    }
  });

  it("does not crash on non-string field values", () => {
    const { errors } = validateStudentPayload({ ...valid, fullName: { $ne: 1 }, email: ["a@b.co"], course: 5 });
    assert.ok(errors.length >= 3);
  });
});

describe("validateStudentIdParam", () => {
  const run = (id) => {
    const req = { params: { id } };
    let error;
    validateStudentIdParam(req, {}, (e) => (error = e));
    return { req, error };
  };

  it("accepts positive integers", () => {
    const { req, error } = run("12");
    assert.equal(error, undefined);
    assert.equal(req.studentIdParam, 12);
  });

  it("rejects zero, negatives, decimals, text and huge numbers", () => {
    for (const id of ["0", "-1", "1.5", "abc", "1e3", "99999999999"]) {
      assert.equal(run(id).error?.status, 400, `id ${id} should be rejected`);
    }
  });
});
