"""
Database seeder — runs automatically on startup via entrypoint.sh
Creates default admin and developer users if they don't exist.
"""
import sys
import os

# Make sure app modules are importable
sys.path.insert(0, os.path.dirname(__file__))

from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from sqlalchemy.exc import IntegrityError


def seed():
    db = SessionLocal()
    try:
        seed_users = [
            {
                "name": "Admin User",
                "email": "admin@example.com",
                "password": "admin123",
                "role": UserRole.admin,
            },
            {
                "name": "Developer User",
                "email": "dev@example.com",
                "password": "dev123",
                "role": UserRole.developer,
            },
        ]

        for u in seed_users:
            existing = db.query(User).filter(User.email == u["email"]).first()
            if not existing:
                user = User(
                    name=u["name"],
                    email=u["email"],
                    hashed_password=get_password_hash(u["password"]),
                    role=u["role"],
                )
                db.add(user)
                db.commit()
                print(f"✅ Seeded: {u['email']} / {u['password']} ({u['role'].value})")
            else:
                print(f"ℹ️  Already exists: {u['email']} — skipping")

    except IntegrityError as e:
        db.rollback()
        print(f"⚠️  Seed error (IntegrityError): {e}")
    except Exception as e:
        db.rollback()
        print(f"⚠️  Seed error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
