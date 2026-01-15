Incivility Reporting API
A multilingual (AR/FR/EN) incident reporting platform for municipalities — backend API (Flask) and frontend (Vite). 
This repository contains the API, web frontend, data seeds, and dev tooling to run locally or with Docker.

Quick summary
Backend: Flask (REST API), SQLAlchemy, Alembic migrations
Frontend: Vite + vanilla JS (in frontend/)
Database: PostgreSQL (+ PostGIS used by some geospatial models)
Tests: pytest (see tests/)
Repository structure (high level)
backend/ — Flask API, migrations, models, services, seeds and Dockerfiles
frontend/ — Vite-based UI
tests/ — backend tests
Prerequisites
Python 3.10+ (backend Dockerfile uses 3.10)
Node.js 16+ (frontend)
PostgreSQL (recommended with PostGIS for geo features)
Docker & Docker Compose (optional, for containerized dev)
Local development
Backend (Windows)
cd into backend:
cd backend
Create and activate virtualenv:
python -m venv .venv
.venv\Scripts\Activate.ps1    # PowerShell
Install dependencies:
pip install -r requirements.txt
Set required environment variables (example):
$env:FLASK_APP = 'app'
$env:FLASK_ENV = 'development'
$env:DATABASE_URL = 'postgresql://user:pass@localhost:5432/incivility_reports_dev'
$env:JWT_SECRET_KEY = '<your-secret>'
$env:SENDGRID_API_KEY = '<key>'
$env:SENDGRID_SENDER_EMAIL = 'noreply@example.org'
Run migrations and seed data:
flask db upgrade
python seed_complete.py
Start the backend:
flask run --host=0.0.0.0
Frontend
From the repo root:
cd frontend
npm install
npm run dev
The Vite dev server will start (check console for URL).
Using Docker Compose (recommended for dev)
The backend/docker-compose.yml provides a simple dev configuration. Example (from inside backend/):

docker compose up --build
This will build the API container and run it; you still need a Postgres instance reachable by the DATABASE_URL env var defined in the compose file.

Environment variables
Important variables used by the backend include:

DATABASE_URL — SQLAlchemy DB URL
FLASK_APP, FLASK_ENV, FLASK_DEBUG
JWT_SECRET_KEY
SENDGRID_API_KEY, SENDGRID_SENDER_EMAIL, EMAIL_VERIFICATION_REDIRECT_URL

Running tests
From the repository root (or backend/) with the virtualenv active:

pip install -r backend/requirements.txt
pytest -q
Database migrations & seeding
Migrations are managed by Alembic / flask migrate / flask db upgrade (see backend/migrations/).
Use python backend/seed_complete.py to populate master data (municipalities, categories, etc.).
Contributing
Open issues or PRs for bugs and feature requests.
Run tests and include new tests for added functionality.
Keep changes small and documented in PR descriptions.

📫 Contact
If you need help running the project or want to contribute, open an issue or a pull request on GitHub.
Thank you for working on this project! ⚡️

132 lines, 502 words, 3815 chars
