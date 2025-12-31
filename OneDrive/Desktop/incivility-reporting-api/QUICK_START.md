# Quick Start - Officials API

## Root Admin Login (Test Now)

```bash
curl -X POST http://localhost:5000/api/v1/officials/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@system.local",
    "password": "SuperSecureRootAdmin123!"
  }'
```

**Response:**
```json
{
  "access_token": "ROOT_ADMIN_TOKEN",
  "refresh_token": "ROOT_ADMIN_REFRESH",
  "role": "super_admin",
  "department_key": null,
  "message": "Root Admin authenticated successfully (for testing only)"
}
```

## Available Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/v1/officials/login` | No | Login (any user) |
| POST | `/api/v1/officials/invite` | Yes (SUPER_ADMIN) | Invite new official |
| POST | `/api/v1/officials/verify-email` | No | Verify email & set password |
| POST | `/api/v1/officials/refresh` | No | Refresh access token |
| PATCH | `/api/v1/officials/change-password` | Yes | Change password |
| PATCH | `/api/v1/officials/home-municipality` | Yes | Set home municipality |

## Test Workflow

### 1. Root Admin Login
```
POST /api/v1/officials/login
Body: {
  "email": "admin@system.local",
  "password": "SuperSecureRootAdmin123!"
}
```

### 2. Invite New Official (as Root Admin)
```
POST /api/v1/officials/invite
Authorization: Bearer ROOT_ADMIN_TOKEN
Body: {
  "email": "mayor@city.gov",
  "first_name": "John",
  "last_name": "Smith",
  "role": "MAYOR",
  "work_municipality_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

### 3. Verify Email & Set Password
```
POST /api/v1/officials/verify-email
Body: {
  "email": "mayor@city.gov",
  "token": "verification_token_from_email",
  "password": "MayorSecurePass123!"
}
```

### 4. Official Login
```
POST /api/v1/officials/login
Body: {
  "email": "mayor@city.gov",
  "password": "MayorSecurePass123!"
}
```

## In Insomnia

1. Create collection "Incivility API"
2. Create environment with `baseUrl` = `http://localhost:5000`
3. Create requests using `{{baseUrl}}/api/v1/officials/...` URLs
4. After login, save `access_token` to environment variable
5. Use `Authorization: Bearer {{accessToken}}` in headers

## Files Modified

- `backend/models/municipality_official.py` - Added verification fields
- `backend/models/enums.py` - Added SUPER_ADMIN role  
- `backend/resources/officials.py` - Created new API resource (346 lines)
- `backend/app.py` - Registered officials blueprint
- `backend/migrations/versions/1d854144d67c_*.py` - Database schema updates

## Database Status

✅ All migrations applied successfully
✅ Database schema updated
✅ Docker containers running

## Status

🟢 **READY FOR TESTING**
