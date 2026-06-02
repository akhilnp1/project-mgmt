# ProjectFlow — Mini Project Management System

A full-stack project management application built with **FastAPI + PostgreSQL** (backend) and **Next.js** (frontend), containerised with Docker.

---

## Architecture

```
project-mgmt/
├── backend/                  # FastAPI application
│   ├── app/
│   │   ├── api/v1/           # Route handlers (endpoints)
│   │   │   └── endpoints/    # auth.py, users.py, projects.py, tasks.py
│   │   ├── core/             # config.py, security.py (JWT + password hashing)
│   │   ├── db/               # session.py (SQLAlchemy engine + Base)
│   │   ├── models/           # SQLAlchemy ORM models (User, Project, Task)
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Business logic layer
│   │   └── main.py           # FastAPI app + CORS + lifespan
│   ├── migrations/           # Alembic migration files
│   ├── tests/                # Pytest unit tests
│   ├── seed.py               # Initial data seeder
│   ├── entrypoint.sh         # Docker startup (migrate → seed → serve)
│   └── requirements.txt
├── frontend/                 # Next.js 14 application
│   └── src/
│       ├── app/              # App Router pages
│       │   ├── login/        # Login page
│       │   ├── projects/     # Project list + create modal
│       │   └── tasks/        # Kanban task board + create modal
│       ├── components/       # Navbar
│       ├── lib/api.ts        # Axios API client
│       └── types/            # TypeScript interfaces
├── docker-compose.yml
└── postman_collection.json
```

### Layered Architecture (Backend)

```
HTTP Request → Router → Endpoint → Service → Repository (SQLAlchemy ORM) → PostgreSQL
                                      ↓
                                  Schemas (Pydantic validation)
```

- **Endpoints** — HTTP interface only; no business logic
- **Services** — All business logic, DB transactions, validation
- **Models** — SQLAlchemy ORM; mirrors DB schema exactly
- **Schemas** — Pydantic models for request validation and response serialisation

---

## ER Diagram

```
┌──────────────────┐         ┌──────────────────────┐         ┌───────────────────────┐
│      users       │         │       projects        │         │        tasks          │
├──────────────────┤         ├──────────────────────┤         ├───────────────────────┤
│ id (PK)          │◄────────│ created_by (FK)       │◄────────│ project_id (FK)       │
│ name             │         │ id (PK)               │         │ id (PK)               │
│ email (UNIQUE)   │         │ name                  │         │ title                 │
│ hashed_password  │◄────────│ description           │         │ description           │
│ role             │  assign │ created_at            │         │ status                │
│ created_at       │         │ updated_at            │         │ assigned_to (FK→users)│
│ updated_at       │         └──────────────────────┘         │ due_date              │
└──────────────────┘                                           │ created_at            │
                                                               │ updated_at            │
                                                               └───────────────────────┘
```

**Roles:** `admin` | `developer`  
**Task statuses:** `todo` | `in_progress` | `in_review` | `done`

---

## Setup

### Prerequisites
- [Docker](https://www.docker.com/) and Docker Compose

### Run with Docker (recommended)

```bash
docker compose up --build
```

Services start on:
- **Frontend** → http://localhost:3000
- **Backend API** → http://localhost:8000
- **API Docs (Swagger)** → http://localhost:8000/docs
- **PostgreSQL** → localhost:5432

### Demo Credentials (auto-seeded)

| Role      | Email               | Password  |
|-----------|---------------------|-----------|
| Admin     | admin@example.com   | admin123  |
| Developer | dev@example.com     | dev123    |

### Run Locally (without Docker)

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                               # edit DATABASE_URL if needed
alembic upgrade head
python seed.py
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env.local                        # set NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

### Run Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

---

## API Documentation

Full interactive docs at `/docs` (Swagger UI) and `/redoc` when running.

### Authentication

```
POST /api/v1/auth/login
Body: { "email": "...", "password": "..." }
Returns: { "access_token": "...", "token_type": "bearer", "user": {...} }
```

All other endpoints require: `Authorization: Bearer <token>`

### Users

| Method | Endpoint            | Auth    | Description         |
|--------|---------------------|---------|---------------------|
| POST   | /api/v1/users       | Admin   | Create user         |
| GET    | /api/v1/users       | Any     | List users (paged)  |
| GET    | /api/v1/users/{id}  | Any     | Get user by ID      |
| PATCH  | /api/v1/users/{id}  | Admin   | Update user         |

### Projects

| Method | Endpoint               | Auth    | Description            |
|--------|------------------------|---------|------------------------|
| POST   | /api/v1/projects       | Any     | Create project         |
| GET    | /api/v1/projects       | Any     | List projects (paged)  |
| GET    | /api/v1/projects/{id}  | Any     | Get project            |
| PATCH  | /api/v1/projects/{id}  | Owner/Admin | Update project    |
| DELETE | /api/v1/projects/{id}  | Owner/Admin | Delete project    |

### Tasks

| Method | Endpoint                       | Auth    | Description                  |
|--------|--------------------------------|---------|------------------------------|
| POST   | /api/v1/tasks                  | Any     | Create task                  |
| GET    | /api/v1/tasks                  | Any     | List tasks (filter + paged)  |
| GET    | /api/v1/tasks/{id}             | Any     | Get task                     |
| PATCH  | /api/v1/tasks/{id}             | Any     | Update task                  |
| PATCH  | /api/v1/tasks/{id}/assign      | Any     | Assign task to user          |
| PATCH  | /api/v1/tasks/{id}/status      | Any     | Update task status           |
| DELETE | /api/v1/tasks/{id}             | Admin   | Delete task                  |

**Task list filters (query params):** `project_id`, `status`, `assigned_to`, `page`, `page_size`

### Pagination

All list endpoints return:
```json
{
  "total": 42,
  "page": 1,
  "page_size": 20,
  "total_pages": 3,
  "items": [...]
}
```

---

## Environment Variables

See `backend/.env.example` and `frontend/.env.example`.

| Variable                  | Default                        | Description              |
|---------------------------|--------------------------------|--------------------------|
| DATABASE_URL              | postgresql://...               | PostgreSQL connection    |
| SECRET_KEY                | (change me!)                   | JWT signing secret       |
| ACCESS_TOKEN_EXPIRE_MINUTES | 1440                         | Token lifetime (24h)     |
| ALLOWED_ORIGINS           | ["http://localhost:3000"]      | CORS allowed origins     |
| NEXT_PUBLIC_API_URL       | http://localhost:8000          | Frontend → backend URL   |

---

## Bonus Features Implemented

- ✅ Docker setup (multi-stage frontend build, health checks)
- ✅ Swagger / ReDoc documentation (`/docs`, `/redoc`)
- ✅ Role-based access control (admin vs developer)
- ✅ Unit tests (pytest, 15+ test cases)
- ✅ Clean layered architecture (endpoints → services → models)
- ✅ DB transactions via SQLAlchemy sessions
- ✅ Pagination on all list endpoints
- ✅ Input validation via Pydantic v2
- ✅ Proper HTTP status codes (201, 204, 400, 401, 403, 404, 409)
