# API Endpoints Documentation

## Authentication Endpoints

### Citizen Authentication
- **Authorization**: None
- **URL**: `POST /api/v1/auth/register`
- **Body**: `{"email": "string", "password": "string", "full_name": "string", "home_municipality_id": "uuid"}`

- **Authorization**: None
- **URL**: `POST /api/v1/auth/login`
- **Body**: `{"email": "string", "password": "string"}`

- **Authorization**: JWT (Citizen)
- **URL**: `POST /api/v1/auth/verify-email`
- **Body**: `{"code": "string"}`

- **Authorization**: JWT (Citizen)
- **URL**: `POST /api/v1/auth/resend-verification`

- **Authorization**: JWT
- **URL**: `POST /api/v1/auth/refresh`

### Official Authentication
- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/set-password`
- **Body**: `{"password": "string"}`

- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/set-home-municipality`
- **Body**: `{"municipality_id": "uuid"}`

- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/verify-code`
- **Body**: `{"code": "string"}`

- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/complete-setup`

- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/resend-code`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/officials/invite`
- **Body**: `{"email": "string", "full_name": "string", "department_key": "enum", "role": "enum"}`

- **Authorization**: None
- **URL**: `POST /api/v1/officials/authenticate`
- **Body**: `{"email": "string", "password": "string"}`

- **Authorization**: JWT (Official)
- **URL**: `POST /api/v1/officials/refresh`

- **Authorization**: JWT (Official)
- **URL**: `GET /api/v1/officials/me`

- **Authorization**: JWT (Official)
- **URL**: `GET /api/v1/officials/home-municipality`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/officials/revoke-access`
- **Body**: `{"official_id": "uuid"}`

## Report Management

### Citizen Reports
- **Authorization**: JWT (Citizen)
- **URL**: `POST /api/v1/reports`
- **Body**: `{"title": "string", "description": "string", "category_id": "uuid", "latitude": "float", "longitude": "float", "photos": ["base64"]}`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/me`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/{case_id}`

- **Authorization**: JWT (Citizen)
- **URL**: `POST /api/v1/reports/{case_id}/confirm`
- **Body**: `{"confirmation": "yes/no", "comment": "string"}`

- **Authorization**: JWT (Citizen)
- **URL**: `POST /api/v1/reports/{case_id}/resolve`
- **Body**: `{"satisfaction": "int", "comment": "string"}`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/heatmap`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/citizen/stats`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/citizen/my-validations`

- **Authorization**: JWT (Citizen)
- **URL**: `GET /api/v1/reports/citizen/my-comments`

### Public Reports
- **Authorization**: None
- **URL**: `GET /api/v1/reports/public/municipalities`

- **Authorization**: None
- **URL**: `GET /api/v1/reports/public/categories`

- **Authorization**: None
- **URL**: `GET /api/v1/reports/public/statuses`

- **Authorization**: None
- **URL**: `GET /api/v1/reports/public/stats`

- **Authorization**: JWT (Official)
- **URL**: `GET /api/v1/reports/statistics`

## Worker Endpoints

- **Authorization**: JWT (Worker)
- **URL**: `GET /api/v1/workers/tasks`

- **Authorization**: JWT (Worker)
- **URL**: `GET /api/v1/workers/tasks/{case_id}`

- **Authorization**: JWT (Worker)
- **URL**: `PATCH /api/v1/workers/tasks/{case_id}/status`
- **Body**: `{"status": "enum", "notes": "string"}`

- **Authorization**: JWT (Worker)
- **URL**: `POST /api/v1/workers/tasks/{case_id}/resolution`
- **Body**: `{"resolution_details": "string", "photos": ["base64"], "resource_usage": [{"resource_id": "uuid", "quantity": "float"}]}`

- **Authorization**: JWT (Worker)
- **URL**: `GET /api/v1/workers/stats`

## Department Head Endpoints

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/incidents`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/incidents/{case_id}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/workers`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `POST /api/v1/dept-heads/incidents/{case_id}/assign`
- **Body**: `{"worker_id": "uuid"}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `POST /api/v1/dept-heads/incidents/{case_id}/priority-boost`
- **Body**: `{"boost_amount": "float", "reason": "string"}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `POST /api/v1/dept-heads/incidents/{case_id}/notes`
- **Body**: `{"notes": "string"}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/analytics/department`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/stats`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/analytics/resource-usage`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/resource-allocations`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `POST /api/v1/dept-heads/workers`
- **Body**: `{"email": "string", "full_name": "string"}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/resources`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `GET /api/v1/dept-heads/analytics/budget`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `POST /api/v1/dept-heads/budget/spend`
- **Body**: `{"amount": "float", "description": "string"}`

- **Authorization**: JWT (Dept Head/Mayor)
- **URL**: `PATCH /api/v1/dept-heads/incidents/{case_id}/status`
- **Body**: `{"status": "enum", "notes": "string"}`

## Mayor Endpoints

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/dashboard`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/stats`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/ai-suggestions`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/approvals/pending`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/reports/recent`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/analytics/details`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/reports`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/reports/{report_id}`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/mayors/reports/{report_id}/boost-priority`
- **Body**: `{"boost_amount": "float", "reason": "string"}`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/mayors/budget/overall`
- **Body**: `{"amount": "float"}`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget/analytics`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget/history`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget/analytics/timeseries`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget/departments/{dept_key}`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/mayors/budget/departments/{dept_key}/increment`
- **Body**: `{"amount": "float"}`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/budget/departments/{dept_key}/alerts`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/resources`

- **Authorization**: JWT (Mayor)
- **URL**: `GET /api/v1/mayors/resources/{resource_id}`

- **Authorization**: JWT (Mayor)
- **URL**: `POST /api/v1/mayors/resources/allocate`
- **Body**: `{"resource_id": "uuid", "department_key": "enum", "quantity": "int"}`