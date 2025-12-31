# Officials API - Complete Testing Guide

## Base URL
```
http://localhost:5000/api/v1
```

## Endpoints Overview

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/officials/login` | POST | No | Login (any role) |
| `/officials/invite` | POST | Yes | Invite new official |
| `/officials/verify-email` | POST | No | Verify email & set password |
| `/officials/refresh` | POST | No | Refresh access token |
| `/officials/change-password` | PATCH | Yes | Change password |
| `/officials/home-municipality` | PATCH | Yes | Set home municipality |

---

## 1. Login (Any User)

**Endpoint:** `POST /officials/login`  
**Auth Required:** No

**Request:**
```json
{
  "email": "admin@system.local",
  "password": "SuperSecureRootAdmin123!"
}
```

**Success Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "official": {
    "id": "root-admin-super-user-000",
    "email": "admin@system.local",
    "full_name": "System Administrator",
    "role": "SUPER_ADMIN",
    "department_key": null
  }
}
```

**Error Response (401):**
```json
{
  "code": 401,
  "status": "Unauthorized",
  "message": "Invalid email or password"
}
```

---

## 2. Invite New Official

**Endpoint:** `POST /officials/invite`  
**Auth Required:** Yes (JWT Token)  
**Who Can Use:** Root Admin, Mayor, Dept Head

**Headers:**
```
Authorization: Bearer <your_access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "email": "mayor@city.gov",
  "full_name": "John Smith",
  "initial_password": "MayorPass123!",
  "work_municipality_id": "550e8400-e29b-41d4-a716-446655440000",
  "role": "mayor",
  "department_key": null
}
```

**Field Details:**
- `email`: Official's email (must be unique)
- `full_name`: Full name (max 100 chars)
- `initial_password`: Temporary password (min 8 chars, must have uppercase, lowercase, special char)
- `work_municipality_id`: UUID of municipality (get from municipalities endpoint)
- `role`: One of: `mayor`, `dept_head`, `field_worker`
- `department_key`: Required if role is `dept_head` or `field_worker`. Options: `parks_green_spaces`, `urban_planning`, `sanitation_health`, `shared_services`

**Success Response (201):**
```json
{
  "success": true,
  "message": "Official account created. Verification email sent.",
  "official_id": "123e4567-e89b-12d3-a456-426614174000",
  "email": "mayor@city.gov"
}
```

**Error Response (403):**
```json
{
  "code": 403,
  "status": "Forbidden",
  "message": "You do not have permission to create this type of official"
}
```

---

## 3. Verify Email & Set Password

**Endpoint:** `POST /officials/verify-email`  
**Auth Required:** No

**How to get token:**
- In development: Check Docker logs or your email service
- The verification token is sent to the official's email

**Request:**
```json
{
  "token": "verification_token_from_email",
  "password": "NewPassword123!"
}
```

**Field Details:**
- `token`: Verification token from email (expires in 30 days)
- `password`: New password (min 8 chars, must have uppercase, lowercase, special char)

**Success Response (200):**
```json
{
  "success": true,
  "message": "Email verified successfully. You can now login.",
  "official_id": "123e4567-e89b-12d3-a456-426614174000"
}
```

**Error Response (404):**
```json
{
  "code": 404,
  "status": "Not Found",
  "message": "Invalid or expired verification token"
}
```

---

## 4. Refresh Token

**Endpoint:** `POST /officials/refresh`  
**Auth Required:** No

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Success Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

## 5. Change Password

**Endpoint:** `PATCH /officials/change-password`  
**Auth Required:** Yes (JWT Token)

**Headers:**
```
Authorization: Bearer <your_access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "old_password": "OldPassword123!",
  "new_password": "NewPassword456!"
}
```

**Field Details:**
- `old_password`: Current password (must be correct)
- `new_password`: New password (min 8 chars, must have uppercase, lowercase, special char)

**Success Response (200):**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Error Response (401):**
```json
{
  "code": 401,
  "status": "Unauthorized",
  "message": "Current password is incorrect"
}
```

---

## 6. Set Home Municipality

**Endpoint:** `PATCH /officials/home-municipality`  
**Auth Required:** Yes (JWT Token)

**Headers:**
```
Authorization: Bearer <your_access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "home_municipality_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Field Details:**
- `home_municipality_id`: UUID of municipality to set as home

**Success Response (200):**
```json
{
  "success": true,
  "message": "Home municipality set successfully",
  "official_id": "123e4567-e89b-12d3-a456-426614174000"
}
```

**Error Response (404):**
```json
{
  "code": 404,
  "status": "Not Found",
  "message": "Home municipality not found"
}
```

---

## Testing Workflow in Insomnia

### Step 1: Root Admin Login
1. Create POST request: `http://localhost:5000/api/v1/officials/login`
2. Body:
```json
{
  "email": "admin@system.local",
  "password": "SuperSecureRootAdmin123!"
}
```
3. Copy the `access_token` value

### Step 2: Create Environment Variable
1. In Insomnia, create/edit environment
2. Add variable: `token` = (paste your access_token)

### Step 3: Invite Official
1. Create POST request: `{{ base_url }}/officials/invite`
2. Headers: `Authorization: Bearer {{ token }}`
3. Body:
```json
{
  "email": "newofficial@city.gov",
  "full_name": "Jane Doe",
  "initial_password": "TempPass123!",
  "work_municipality_id": "550e8400-e29b-41d4-a716-446655440000",
  "role": "mayor",
  "department_key": null
}
```

### Step 4: Verify Email (Simulate)
1. In Docker logs, find the verification token:
```bash
docker-compose logs web | grep "verification"
```
2. Create POST request: `{{ base_url }}/officials/verify-email`
3. Body:
```json
{
  "token": "token_from_logs",
  "password": "NewPassword123!"
}
```

### Step 5: Login as New Official
1. Create POST request: `{{ base_url }}/officials/login`
2. Body:
```json
{
  "email": "newofficial@city.gov",
  "password": "NewPassword123!"
}
```
3. Update `{{ token }}` with new access_token

### Step 6: Change Password
1. Create PATCH request: `{{ base_url }}/officials/change-password`
2. Headers: `Authorization: Bearer {{ token }}`
3. Body:
```json
{
  "old_password": "NewPassword123!",
  "new_password": "UpdatedPassword456!"
}
```

### Step 7: Set Home Municipality
1. Create PATCH request: `{{ base_url }}/officials/home-municipality`
2. Headers: `Authorization: Bearer {{ token }}`
3. Body:
```json
{
  "home_municipality_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

## Password Requirements

All passwords must:
- Minimum 8 characters
- At least 1 uppercase letter (A-Z)
- At least 1 lowercase letter (a-z)
- At least 1 special character (!@#$%^&* etc.)

**Valid Examples:** `Pass123!`, `MySecure@Pass`, `NewPass#2025`  
**Invalid Examples:** `password123` (no special char), `ABC123` (too short)

---

## Role Hierarchy

Who can create who:
- **Root Admin**: Can create Mayors
- **Mayor**: Can create Dept Heads & Field Workers
- **Dept Head**: Can create Field Workers
- **Field Worker**: Cannot create anyone

---

## Getting Municipality IDs

If you need to find municipality UUIDs, you'll need a `/municipalities` endpoint (if available). For testing, use a valid UUID format:
```
550e8400-e29b-41d4-a716-446655440000
```

---

## Tips for Testing

1. **Save tokens to environment variables** after each login for easy reuse
2. **Use consistent email addresses** in the same testing session
3. **Check Docker logs** if verification emails aren't visible:
   ```bash
   docker-compose logs web --tail 50
   ```
4. **Tokens expire in 15 minutes** - use refresh endpoint to get new ones
5. **Database persists between restarts** - clear old test data if needed
