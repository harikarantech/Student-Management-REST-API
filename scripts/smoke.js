// End-to-end check of the running API (the same plan as the Postman collection).
// Start the server first, then: npm run smoke   (or: node scripts/smoke.js http://localhost:5000)
const base = (process.argv[2] || process.env.API_URL || "http://localhost:5000").replace(/\/$/, "");
const stamp = Date.now();
const email = `smoke.${stamp}@example.com`;
const studentId = `SMK-${String(stamp).slice(-9)}`;
const valid = { studentId, fullName: "Smoke Test", email, phone: "9876543210", course: "Computer Science", year: 2 };

let passed = 0;
let failed = 0;

async function call(method, path, body, rawBody) {
  const res = await fetch(base + path, {
    method,
    headers: body !== undefined || rawBody !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, json };
}

function check(name, condition, detail = "") {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`); }
}

console.log(`Testing ${base}\n`);

let created;
{
  const r = await call("GET", "/api/health");
  check("Health: 200 and database connected", r.status === 200 && r.json?.database === "connected", JSON.stringify(r));
}
{
  const r = await call("POST", "/api/students", valid);
  created = r.json?.data;
  check("Register valid: 201 with created record", r.status === 201 && created?.id && created.email === email, JSON.stringify(r));
}
{
  const r = await call("POST", "/api/students", { ...valid, email: email.toUpperCase().replace("SMOKE", "smoke"), studentId: "OTHER-" + stamp });
  check("Duplicate email (case-insensitive): 409", r.status === 409, JSON.stringify(r));
}
{
  const r = await call("POST", "/api/students", { ...valid, email: `other.${stamp}@example.com` });
  check("Duplicate studentId: 409", r.status === 409, JSON.stringify(r));
}
{
  const r = await call("POST", "/api/students", { fullName: "", email: "nope", course: "", year: 9 });
  check("Invalid input: 400 with field errors", r.status === 400 && Array.isArray(r.json?.errors) && r.json.errors.length >= 4, JSON.stringify(r));
}
{
  const r = await call("POST", "/api/students", undefined, "{ not json");
  check("Malformed JSON: 400", r.status === 400, JSON.stringify(r));
}
{
  const r = await call("GET", "/api/students");
  check("List: 200 and array containing new student", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.some((s) => s.id === created?.id), JSON.stringify(r).slice(0, 200));
}
{
  const r = await call("GET", `/api/students/${created?.id}`);
  check("Find existing: 200 and same record", r.status === 200 && r.json?.data?.id === created?.id, JSON.stringify(r));
}
{
  const r = await call("GET", "/api/students/999999999");
  check("Find missing: 404", r.status === 404 && r.json?.success === false, JSON.stringify(r));
}
{
  const r = await call("GET", "/api/students/abc");
  check("Invalid id: 400", r.status === 400, JSON.stringify(r));
}
{
  const r = await call("GET", "/api/nope");
  check("Unknown route: 404 JSON", r.status === 404 && r.json?.success === false, JSON.stringify(r));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
