# Incivility Reporting API

A comprehensive Flask-based REST API for managing municipal incident reporting, budget tracking, and resource allocation in a multi-role system (citizens, workers, department heads, mayors).

## Features

- **Multi-Role Authentication**: JWT-based auth for citizens, workers, department heads, and mayors
- **Incident Reporting**: Citizens can report incidents with photos, location, and priority scoring
- **Workflow Management**: Workers resolve incidents, department heads approve, mayors oversee budgets
- **Budget Accounting**: Automatic deduction of predefined costs per incident category on resolution
- **Resource Management**: Track municipal resources, allocations, and usage
- **Internationalization**: Multi-language support (English, Arabic)
- **Real-time Updates**: WebSocket support for live notifications (planned)

## Tech Stack

- **Backend**: Flask + SQLAlchemy + Alembic (PostgreSQL)
- **Frontend**: Vanilla JavaScript + Vite + Tailwind CSS
- **Authentication**: JWT with role-based access control
- **File Storage**: Local/cloud storage for incident photos
- **Deployment**: Docker + GitHub Actions

## Quick Start

### Prerequisites
- Python 3.10+
- PostgreSQL
- Node.js 16+

### Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
flask db upgrade
python seed_complete.py
flask run
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Docker (Full Stack)
```bash
docker-compose up --build
```

## API Documentation

Access Swagger UI at `http://localhost:5000/swagger-ui/` after starting the backend.

## Project Structure

```
incivility-reporting-api/
├── backend/
│   ├── models/          # SQLAlchemy models
│   ├── resources/       # Flask-Smorest endpoints
│   ├── services/        # Business logic (email, storage, captcha)
│   ├── utils/           # Helpers (time, i18n)
│   ├── migrations/      # Alembic DB migrations
│   └── tests/           # Unit tests
├── frontend/
│   ├── src/
│   │   ├── pages/       # Vue-like components
│   │   ├── components/  # Reusable UI components
│   │   ├── services/    # API client
│   │   └── utils/       # Helpers
│   └── public/          # Static assets
└── docs/                # Documentation
```

## Key Models

- **Report**: Incident reports with photos, status, priority
- **Category**: Incident categories with departments and standard costs
- **Municipality**: Municipal entities with budgets and officials
- **DepartmentBudget**: Department-specific budgets and spending
- **Resource**: Municipal resources and allocations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Submit a pull request

## License

MIT License