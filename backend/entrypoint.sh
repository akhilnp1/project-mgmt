#!/bin/bash
set -e

echo "============================================"
echo "  Project Management API — Starting Up"
echo "============================================"

echo ""
echo "⏳ Running database migrations..."
alembic upgrade head
echo "✅ Migrations complete."

echo ""
echo "🌱 Seeding database..."
python seed.py
echo "✅ Seeding complete."

echo ""
echo "🚀 Starting API server..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
