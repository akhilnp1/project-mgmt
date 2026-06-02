"""
Unit tests for Project Management API
Run with: pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.db.session import Base, get_db
from app.core.security import get_password_hash

SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})


@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def admin_token(client):
    from app.models.user import User, UserRole
    db = TestingSessionLocal()
    admin = User(
        name="Admin",
        email="admin@test.com",
        hashed_password=get_password_hash("admin123"),
        role=UserRole.admin,
    )
    db.add(admin)
    db.commit()
    db.close()
    resp = client.post("/api/v1/auth/login", json={"email": "admin@test.com", "password": "admin123"})
    return resp.json()["access_token"]


@pytest.fixture
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


class TestAuth:
    def test_login_success(self, client, admin_token):
        assert admin_token is not None

    def test_login_invalid(self, client):
        resp = client.post("/api/v1/auth/login", json={"email": "bad@test.com", "password": "wrong"})
        assert resp.status_code == 401

    def test_login_returns_token(self, client, admin_token):
        assert len(admin_token) > 10

    def test_me_endpoint(self, client, auth_headers):
        resp = client.get("/api/v1/auth/me", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["email"] == "admin@test.com"


class TestUsers:
    def test_create_user(self, client, auth_headers):
        resp = client.post(
            "/api/v1/users",
            json={"name": "Dev", "email": "dev@test.com", "password": "dev123", "role": "developer"},
            headers=auth_headers,
        )
        assert resp.status_code == 201
        assert resp.json()["email"] == "dev@test.com"

    def test_create_duplicate_user(self, client, auth_headers):
        data = {"name": "Dev", "email": "dup@test.com", "password": "dev123"}
        client.post("/api/v1/users", json=data, headers=auth_headers)
        resp = client.post("/api/v1/users", json=data, headers=auth_headers)
        assert resp.status_code == 409

    def test_list_users(self, client, auth_headers):
        resp = client.get("/api/v1/users", headers=auth_headers)
        assert resp.status_code == 200
        assert "items" in resp.json()

    def test_list_users_pagination(self, client, auth_headers):
        resp = client.get("/api/v1/users?page=1&page_size=5", headers=auth_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert "total" in body and "total_pages" in body

    def test_create_user_requires_admin(self, client):
        resp = client.post(
            "/api/v1/users",
            json={"name": "Dev", "email": "x@test.com", "password": "123456"},
        )
        assert resp.status_code in (401, 403)

    def test_get_user_by_id(self, client, auth_headers):
        created = client.post(
            "/api/v1/users",
            json={"name": "GetMe", "email": "getme@test.com", "password": "pass123"},
            headers=auth_headers,
        ).json()
        resp = client.get(f"/api/v1/users/{created['id']}", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == created["id"]


class TestProjects:
    def test_create_project(self, client, auth_headers):
        resp = client.post(
            "/api/v1/projects",
            json={"name": "Test Project", "description": "A test"},
            headers=auth_headers,
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "Test Project"

    def test_list_projects(self, client, auth_headers):
        resp = client.get("/api/v1/projects", headers=auth_headers)
        assert resp.status_code == 200

    def test_update_project(self, client, auth_headers):
        proj = client.post(
            "/api/v1/projects", json={"name": "Old Name"}, headers=auth_headers,
        ).json()
        resp = client.patch(
            f"/api/v1/projects/{proj['id']}", json={"name": "New Name"}, headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "New Name"

    def test_delete_project(self, client, auth_headers):
        proj = client.post(
            "/api/v1/projects", json={"name": "To Delete"}, headers=auth_headers,
        ).json()
        resp = client.delete(f"/api/v1/projects/{proj['id']}", headers=auth_headers)
        assert resp.status_code == 204

    def test_project_not_found(self, client, auth_headers):
        resp = client.get("/api/v1/projects/99999", headers=auth_headers)
        assert resp.status_code == 404

    def test_project_requires_auth(self, client):
        resp = client.get("/api/v1/projects")
        assert resp.status_code in (401, 403)


class TestTasks:
    def _create_project(self, client, auth_headers):
        return client.post(
            "/api/v1/projects", json={"name": "Proj"}, headers=auth_headers,
        ).json()

    def test_create_task(self, client, auth_headers):
        proj = self._create_project(client, auth_headers)
        resp = client.post(
            "/api/v1/tasks",
            json={"title": "Task 1", "project_id": proj["id"]},
            headers=auth_headers,
        )
        assert resp.status_code == 201
        assert resp.json()["status"] == "todo"

    def test_list_tasks_filter_by_project(self, client, auth_headers):
        proj = self._create_project(client, auth_headers)
        client.post("/api/v1/tasks", json={"title": "T1", "project_id": proj["id"]}, headers=auth_headers)
        resp = client.get(f"/api/v1/tasks?project_id={proj['id']}", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["total"] >= 1

    def test_update_task_status(self, client, auth_headers):
        proj = self._create_project(client, auth_headers)
        task = client.post(
            "/api/v1/tasks", json={"title": "T1", "project_id": proj["id"]}, headers=auth_headers,
        ).json()
        resp = client.patch(
            f"/api/v1/tasks/{task['id']}/status",
            json={"status": "in_progress"},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "in_progress"

    def test_filter_by_status(self, client, auth_headers):
        proj = self._create_project(client, auth_headers)
        task = client.post(
            "/api/v1/tasks", json={"title": "T1", "project_id": proj["id"]}, headers=auth_headers,
        ).json()
        client.patch(f"/api/v1/tasks/{task['id']}/status", json={"status": "done"}, headers=auth_headers)
        resp = client.get("/api/v1/tasks?status=done", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["total"] >= 1

    def test_assign_task(self, client, auth_headers):
        proj = self._create_project(client, auth_headers)
        task = client.post(
            "/api/v1/tasks", json={"title": "Assignable", "project_id": proj["id"]}, headers=auth_headers,
        ).json()
        user = client.post(
            "/api/v1/users",
            json={"name": "Dev", "email": "dev2@test.com", "password": "dev123"},
            headers=auth_headers,
        ).json()
        resp = client.patch(
            f"/api/v1/tasks/{task['id']}/assign",
            json={"assigned_to": user["id"]},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["assigned_to"] == user["id"]

    def test_task_not_found(self, client, auth_headers):
        resp = client.get("/api/v1/tasks/99999", headers=auth_headers)
        assert resp.status_code == 404

    def test_task_invalid_project(self, client, auth_headers):
        resp = client.post(
            "/api/v1/tasks",
            json={"title": "T1", "project_id": 99999},
            headers=auth_headers,
        )
        assert resp.status_code == 404
