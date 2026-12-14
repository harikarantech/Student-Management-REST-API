# Student Management REST API

A REST API for registering and retrieving students, built with **Node.js, Express.js and MySQL** (Week 3 project). It uses the same student fields as the Week 2 React app, so the frontend can switch from `localStorage` to this API later.

## Features

- `POST /api/students` registers a student and returns the created record (201)
- `GET /api/students` lists all students
- `GET /api/students/:id` returns one student
- `GET /api/health` reports server and database status
- Validation (trimmed values, formats, lengths), email normalised to lowercase
- Duplicate email and duplicate student ID return 409, checked in code and enforced by unique indexes
- Parameterized SQL only (`?` placeholders), connection pool, centralized error handling
- Database failures return a controlled 503 and the server keeps running; no SQL, stack traces or credentials reach the client

## Prerequisites

- Node.js 18.11 or newer
- MySQL 8 (or compatible) running locally, and a MySQL user that can create databases

## Setup

```bash
npm install
cp .env.example .env        # then edit DB_USER and DB_PASSWORD
npm run db:init             # creates the student_management database and students table
npm run dev                 # starts the API on http://localhost:5000
```

`npm run db:init` runs `database/schema.sql` using the credentials in `.env`. You can run that file in MySQL Workbench or the `mysql` CLI instead:

```bash
mysql -u your_mysql_user -p < database/schema.sql
```

Other commands: `npm start` (no auto-reload), `npm test` (unit tests, no database needed), `npm run smoke` (end-to-end checks against the running server).

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | none | MySQL user |
| `DB_PASSWORD` | none | MySQL password |
| `DB_NAME` | `student_management` | Database name |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma separated |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | on for localhost | Only change if you see `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` against a remote MySQL 8 |

Never commit `.env`. Only `.env.example` is tracked.

## Database

Table `students`:

| Column | Type | Rule |
|---|---|---|
| `id` | INT UNSIGNED AUTO_INCREMENT | Primary key |
| `student_id` | VARCHAR(20) | Required, unique |
| `full_name` | VARCHAR(100) | Required, 2 to 100 characters |
| `email` | VARCHAR(150) | Required, unique, stored lowercase |
| `phone` | VARCHAR(20) | Optional |
| `course` | VARCHAR(100) | Required |
| `year` | TINYINT UNSIGNED | Required, 1 to 4 |
| `created_at` / `updated_at` | TIMESTAMP | Set automatically (UTC) |

The architecture PDF's baseline had `full_name`, `email`, `phone`, `course`. I added `student_id` and `year` because the Week 2 React form has them, as the PDF asks (reuse the frontend's field names). To go back to the baseline, remove those two columns from `schema.sql`, the model and `validateStudent.js`.

## API

Base URL: `http://localhost:5000`

| Method | Endpoint | Purpose | Success |
|---|---|---|---|
| GET | `/api/health` | Server and database check | 200 (503 if DB down) |
| POST | `/api/students` | Register a student | 201 |
| GET | `/api/students` | List all students (newest first) | 200 |
| GET | `/api/students/:id` | One student by id | 200 |

### Register a student

```bash
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"studentId":"STU-2026-001","fullName":"Aarav Kumar","email":"aarav@example.com","phone":"9876543210","course":"Computer Science","year":2}'
```

```json
{
  "success": true,
  "message": "Student registered",
  "data": {
    "id": 1,
    "studentId": "STU-2026-001",
    "fullName": "Aarav Kumar",
    "email": "aarav@example.com",
    "phone": "9876543210",
    "course": "Computer Science",
    "year": 2,
    "createdAt": "2026-12-14T11:18:26.000Z",
    "updatedAt": "2026-12-14T11:18:26.000Z"
  }
}
```

`year` may be sent as `2` or `"2"` (the React form sends a string); the API always returns a number.

### Request rules

| Field | Rule |
|---|---|
| `studentId` | Required, up to 20 characters, unique |
| `fullName` | Required, 2 to 100 characters |
| `email` | Required, valid format, up to 150 characters, unique (case-insensitive) |
| `phone` | Optional; 10 to 15 digits, optional leading `+`, spaces and dashes allowed |
| `course` | Required, up to 100 characters |
| `year` | Required, 1, 2, 3 or 4 |

### Errors

Every error uses the same shape:

```json
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "email must be a valid email address." }] }
```

| Status | When |
|---|---|
| 400 | Validation failure, malformed JSON, or invalid `:id` |
| 404 | Student id not found, or unknown route |
| 409 | Duplicate email or student ID (`errors` says which field) |
| 413 | Request body over 10 KB |
| 500 | Unexpected server error (generic message only) |
| 503 | MySQL unreachable or unusable (also returned by `/api/health`) |

## Testing

1. **Automated, no database:** `npm test` runs unit tests for validation and the error handler.
2. **End to end:** start the server, then `npm run smoke`. It checks health, register, duplicates, validation, list, find, 404 and malformed JSON, and can be re-run any time.
3. **Postman:** import `postman/Student-Management-API.postman_collection.json`. Run the requests in order or use the Collection Runner. Requests 1 to 9 each include tests, and request 2 generates a unique email and student ID per run. Request 10 is a manual check: stop MySQL, send it, expect 503 and no secrets in the body, then start MySQL again. Skip it in normal runs. Set the `baseUrl` collection variable if you change `PORT`.

## Project structure

```
src/
  config/db.js                    connection pool and connectivity check
  routes/student.routes.js        URL to controller mapping
  middleware/validateStudent.js   body and :id validation
  middleware/errorHandler.js      central error and 404 handling
  controllers/                    read request, choose HTTP response
  services/student.service.js     business rules (duplicates, not found)
  models/student.model.js         the only place SQL lives
  app.js, server.js
database/schema.sql
postman/Student-Management-API.postman_collection.json
scripts/init-db.js, scripts/smoke.js
test/
```

## Connecting the Week 2 React app later

| React action | API call |
|---|---|
| Load student list | `GET http://localhost:5000/api/students` |
| Register student | `POST http://localhost:5000/api/students` |
| View student | `GET http://localhost:5000/api/students/:id` |

Keep the API base URL in a frontend env variable (for example `VITE_API_URL`) and add loading, empty and error states. The React app currently also edits and deletes students; this module only provides register and retrieve, so update and delete endpoints would be a later step. The API's `id` is numeric, while the React app uses string ids, so use `id` from the API as the record key.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `ECONNREFUSED` on startup | MySQL is not running, or `DB_HOST` / `DB_PORT` is wrong |
| `ER_ACCESS_DENIED_ERROR` | Check `DB_USER` and `DB_PASSWORD` in `.env` |
| `ER_BAD_DB_ERROR` or `ER_NO_SUCH_TABLE` | Run `npm run db:init` |
| `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` | Set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (remote MySQL 8 only) |
| `EADDRINUSE` | Another process uses the port; change `PORT` |

## Limitations

No authentication, update/delete endpoints, pagination or deployment config. These are outside the Week 3 brief.
