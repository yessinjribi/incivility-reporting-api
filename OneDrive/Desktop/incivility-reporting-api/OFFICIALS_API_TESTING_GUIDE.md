# Official Accounts Management API - Testing Guide

This guide explains how to test all the new official management endpoints using Insomnia.

## Base URL
```
http://localhost:5000/api/v1
```

## Root Admin Credentials (Hardcoded)
```
Email: admin@system.local
Password: SuperSecureRootAdmin123!
```

## Test Flow

### 1. Root Admin Login

**Request:**
```
POST /officials/login
Content-Type: application/json

{
  "email": "admin@system.local",
  "password": "SuperSecureRootAdmin123!"
}
```

**Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "official": {
    "id": 1,
    "email": "admin@system.local",
    "first_name": "System",
    "last_name": "Administrator",
    "role": "SUPER_ADMIN",
    "municipality_id": null,
    "home_municipality_id": null,
    "is_active": true,
    "created_at": "2025-12-31T09:00:00Z"
  }
}
```

**Save the access_token as environment variable: `accessToken`**

---

### 2. Invite a New Official (Root Admin Only)

**Request:**
```
POST /officials/invite
Content-Type: application/json
Authorization: Bearer {{accessToken}}

{
  "email": "mayor@city.gov",
  "first_name": "John",
  "last_name": "Smith",
  "role": "MAYOR",
  "municipality_id": 1
}
```

**Response (201):**
```json
{
  "id": 2,
  "email": "mayor@city.gov",
  "first_name": "John",
  "last_name": "Smith",
  "role": "MAYOR",
  "municipality_id": 1,
  "home_municipality_id": null,
  "is_active": false,
  "email_verified": false,
  "created_at": "2025-12-31T09:15:00Z",
  "message": "Invitation email sent to mayor@city.gov"
}
```

**Note:** Capture the invitation email (in development, check Flask logs or email service logs) to get the verification token.

---

### 3. Verify Email and Set Password

**Request:**
```
POST /officials/verify-email
Content-Type: application/json

{
  "email": "mayor@city.gov",
  "token": "verification_token_from_email",
  "password": "MayorSecurePass123!"
}
```

**Response (200):**
```json
{
  "message": "Email verified successfully",
  "official": {
    "id": 2,
    "email": "mayor@city.gov",
    "first_name": "John",
    "last_name": "Smith",
    "role": "MAYOR",
    "municipality_id": 1,
    "home_municipality_id": null,
    "is_active": true,
    "email_verified": true,
    "created_at": "2025-12-31T09:15:00Z"
  }
}
```

---

### 4. Login as Verified Official

**Request:**
```
POST /officials/login
Content-Type: application/json

{
  "email": "mayor@city.gov",
  "password": "MayorSecurePass123!"
}
```

**Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "official": {
    "id": 2,
    "email": "mayor@city.gov",
    "first_name": "John",
    "last_name": "Smith",
    "role": "MAYOR",
    "municipality_id": 1,
    "home_municipality_id": null,
    "is_active": true,
    "email_verified": true,
    "created_at": "2025-12-31T09:15:00Z"
  }
}
```

**Save this access_token as environment variable: `mayorAccessToken`**

---

### 5. Refresh Token

**Request:**
```
POST /officials/refresh
Content-Type: application/json

{
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

---

### 6. Change Password

**Request:**
```
PATCH /officials/change-password
Content-Type: application/json
Authorization: Bearer {{mayorAccessToken}}

{
  "current_password": "MayorSecurePass123!",
  "new_password": "NewMayorPassword456!"
}
```

**Response (200):**
```json
{
  "message": "Password changed successfully"
}
```

---

### 7. Set Home Municipality

**Request:**
```
PATCH /officials/home-municipality
Content-Type: application/json
Authorization: Bearer {{mayorAccessToken}}

{
  "home_municipality_id": 1
}
```

**Response (200):**
```json
{
  "message": "Home municipality set successfully",
  "official": {
    "id": 2,
    "email": "mayor@city.gov",
    "first_name": "John",
    "last_name": "Smith",
    "role": "MAYOR",
    "municipality_id": 1,
    "home_municipality_id": 1,
    "is_active": true,
    "email_verified": true,
    "created_at": "2025-12-31T09:15:00Z"
  }
}
```

---

## Error Cases

### Invalid Credentials
```
POST /officials/login
{
  "email": "admin@system.local",
  "password": "wrongpassword"
}
```
**Response (401):**
```json
{
  "error": "Invalid email or password"
}
```

### Invalid Verification Token
```
POST /officials/verify-email
{
  "email": "mayor@city.gov",
  "token": "invalid_token",
  "password": "NewPassword123!"
}
```
**Response (400):**
```json
{
  "error": "Invalid or expired verification token"
}
```

### Unauthorized Access (Non-Root Admin inviting official)
```
POST /officials/invite
{
  "email": "dept@city.gov",
  "first_name": "Jane",
  "last_name": "Doe",
  "role": "DEPARTMENT_HEAD",
  "municipality_id": 1
}
```
**Response (403):**
```json
{
  "error": "Only Root Admin can create official accounts"
}
```

### Missing Authorization Header
```
POST /officials/change-password
{
  "current_password": "OldPass123!",
  "new_password": "NewPass456!"
}
```
**Response (401):**
```json
{
  "error": "Missing authorization token"
}
```

---

## Insomnia Setup Instructions

1. **Create Environment Variables:**
   - Create an environment called "Incivility API Dev"
   - Add variables:
     - `baseUrl`: `http://localhost:5000`
     - `accessToken`: (leave empty initially)
     - `mayorAccessToken`: (leave empty initially)

2. **Create Requests:**
   - Create a folder called "Officials API"
   - Add requests for each endpoint listed above
   - Use `{{baseUrl}}` and `{{accessToken}}` in URLs and headers
   - After each login, manually update the environment variable with the returned token

3. **Alternative: Use Insomnia Response Templates**
   - After Root Admin Login response, select the `access_token` and use Insomnia's "Copy as Environment Variable" feature
   - Repeat for Mayor login

4. **Test Authorization Scenarios:**
   - Test with expired tokens (modify the token slightly)
   - Test without authorization header
   - Test with invalid tokens

---

## Development Notes

- **Email Verification:** In development, verification tokens are logged to the Flask console. Check the Docker container logs:
  ```bash
  docker-compose logs -f web
  ```

- **Database State:** To reset test data, you can:
  - Delete official records directly from the database
  - Or use `flask shell` to clear data programmatically

- **Token Expiration:** 
  - Access tokens expire in 15 minutes
  - Refresh tokens expire in 30 days
  - Always keep a valid refresh token for testing

---

## Security Notes for Production

- Never log or expose tokens in production logs
- Implement rate limiting on `/officials/login` and `/officials/invite`
- Use HTTPS only in production
- Consider implementing TOTP/MFA for Root Admin
- Implement token rotation for sensitive operations
- Add audit logging for all official account operations
- Consider email verification timeout (e.g., 24 hours)
