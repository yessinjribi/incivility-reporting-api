# API Testing Instructions for Insomnia

## Root Admin Credentials

**Email:** `admin@system.local`  
**Password:** `SuperSecureRootAdmin123!`

## Base URL
```
http://localhost:5000/api/v1
```

## Testing Steps in Insomnia

### 1. Create a New Request Collection
- Open Insomnia
- Create a new folder called "Incivility API"

### 2. Test Root Admin Login
1. Create a new POST request
2. **Name:** "Root Admin Login"
3. **URL:** `{{ base_url }}/officials/login`
4. **Headers:** 
   - `Content-Type: application/json`
5. **Body (JSON):**
```json
{
  "email": "admin@system.local",
  "password": "SuperSecureRootAdmin123!"
}
```
6. **Expected Response:** HTTP 200 with JWT tokens

### 3. Environment Variables Setup (Optional but Recommended)
1. In Insomnia, create an environment with:
```json
{
  "base_url": "http://localhost:5000/api/v1",
  "root_admin_email": "admin@system.local",
  "root_admin_password": "SuperSecureRootAdmin123!"
}
```

2. Then use in requests:
   - URL: `{{ base_url }}/officials/login`
   - Body can reference: `{{ root_admin_email }}`, `{{ root_admin_password }}`

## Response from Successful Login
You should receive:
```json
{
  "access_token": "ROOT_ADMIN_TOKEN",
  "refresh_token": "ROOT_ADMIN_REFRESH"
}
```

## Next Steps for Testing Other Endpoints

Once you have the access token:

1. **Add to Headers:** Include `Authorization: Bearer {{ access_token }}` on protected endpoints
2. Create additional requests for:
   - Citizens endpoints
   - Reports endpoints  
   - Categories endpoints
   - Municipalities endpoints

## Testing Your Endpoints

For each endpoint you add:
1. Create a new request in Insomnia
2. Set the method (GET, POST, PUT, DELETE)
3. Enter the URL: `{{ base_url }}/your-endpoint`
4. Add any required headers and body
5. Click "Send" to test
6. Review the response status and data

## Notes
- The API is running on `http://localhost:5000`
- All endpoints require the `/api/v1` prefix
- Root admin login doesn't require any authentication (it's the entry point)
- Other endpoints may require the JWT token in the Authorization header
