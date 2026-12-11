# Dexa WFH Attendance

Web application for employee WFH attendance and HRD employee management.

## Architecture

```text
React + Vite (:8080 in Docker)
        |                     |
        v                     v
employee-service (:3001)   attendance-service (:3002)
        |                     |
        +----------+----------+
                   v
               MySQL 8
        employee_db / attendance_db
```

The two NestJS services are separate applications with separate databases. The
employee service issues JWTs; the attendance service verifies the same
`JWT_SECRET` and stores an employee ID/name snapshot from the token. No
attendance request calls the employee service.

## Technology

- Frontend: React, TypeScript, Vite, React Router, Axios
- Backend: NestJS, TypeScript, TypeORM, Passport JWT
- Database: MySQL 8
- Photo storage: local disk, served publicly under `/uploads/`
- Local containers: Docker Compose

## Run everything with Docker

Copy each service's example environment file:

```bash
cp services/employee-service/.env.example services/employee-service/.env
cp services/attendance-service/.env.example services/attendance-service/.env
```

Keep `JWT_SECRET` identical in both files. The example uses `change-me` for
local testing only; set a strong private value before using real accounts or
data. Then build and start all containers:

```bash
docker compose up --build
```

Open the frontend at <http://localhost:8080>. The APIs are available at
`http://localhost:3001` and `http://localhost:3002`; MySQL is exposed on host
port `3309`. Compose overrides the service `.env` database host/port with
`mysql:3306` for container-to-container connections.

Data is persisted in the `mysql_data` and `attendance_uploads` named volumes.
`docker compose down` stops containers but preserves data. **`docker compose
down -v` removes both volumes and permanently deletes the local database and
uploaded photos.**

### Optional local domain

On a machine with Apache, `docker/apache/dexa-test.conf` configures a local-only
virtual host that proxies `http://dexa-test.test` to the Docker frontend on port
`8080`. Add `127.0.0.1 dexa-test.test` to `/etc/hosts`, install the virtual host
in Apache's `sites-available`, enable it, validate the Apache configuration,
and reload Apache. The frontend still calls the APIs at `localhost:3001` and
`localhost:3002`, so this setup is intended for a browser on the same machine.

## Run locally without Dockerized applications

Start only MySQL:

```bash
docker compose up -d mysql
```

The local `.env.example` settings use MySQL at `localhost:3309`. Copy the
service environment files as shown above, then start each application in a
separate terminal:

```bash
cd services/employee-service
npm ci
npm run start:dev
```

```bash
cd services/attendance-service
npm ci
npm run start:dev
```

```bash
cd frontend
npm ci
npm run dev
```

Vite prints its local URL (normally <http://localhost:5173>). The browser calls
the APIs directly at ports `3001` and `3002`. To change those addresses, set
`VITE_EMPLOYEE_API_URL` or `VITE_ATTENDANCE_API_URL` before building/starting
the frontend.

## Demo accounts

The employee service creates these accounts on its first start if no admin
account exists:

| Role | Email | Password |
|---|---|---|
| Admin / HRD | `admin@dexa.test` | `Admin123!` |
| Employee | `employee@dexa.test` | `Employee123!` |

These are public demo credentials, not production credentials. Passwords are
stored as bcrypt hashes.

## Main API routes

All protected routes require `Authorization: Bearer <accessToken>`.

### Employee service (`:3001`)

| Method | Route | Access |
|---|---|---|
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Authenticated |
| GET | `/employees?search=&role=&isActive=&page=&limit=` | Admin |
| GET | `/employees/:id` | Admin |
| POST | `/employees` | Admin |
| PATCH | `/employees/:id` | Admin |
| PATCH | `/employees/:id/activate` | Admin |
| DELETE | `/employees/:id` | Admin; soft-deactivates |

### Attendance service (`:3002`)

| Method | Route | Access |
|---|---|---|
| POST | `/attendances` | Employee; multipart field `photo`, optional `notes` |
| GET | `/attendances/me?page=&limit=` | Employee |
| GET | `/attendances?date_from=&date_to=&employee=&page=&limit=` | Admin, view-only |
| GET | `/uploads/attendance/:filename` | Public photo |

Attendance date/time is generated on the server in `Asia/Jakarta`. Photos are
restricted to JPEG/PNG up to 5 MB. A database unique constraint allows one
attendance per employee per date. Admins have no attendance create, update, or
delete route.

## Database and tests

`docs/schema.sql` documents the tables, keys, and indexes. During this test,
`DB_SYNCHRONIZE=true` lets TypeORM create/update tables automatically. For
production, use reviewed TypeORM migrations instead of `synchronize`.

Run the backend checks from each service directory:

```bash
npm run build
npm test
npm run lint
```

Run the frontend checks from `frontend/`:

```bash
npm run build
npm run lint
```

The e2e tests require the configured MySQL database to be available. The
project intentionally keeps tests focused and does not include a large
automated browser suite.

## Project structure

```text
docker-compose.yml
docker/mysql/init.sql
docker/apache/dexa-test.conf
docs/schema.sql
frontend/                      React + Vite application
services/employee-service/     Login, JWT, employee management, seed
services/attendance-service/   Attendance API, photo upload, monitoring
```
