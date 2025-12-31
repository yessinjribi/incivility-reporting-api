================================================================================
INSOMNIA TESTING GUIDE - NEW CITIZEN ENDPOINTS
================================================================================

## BASE URL
http://localhost:5000/api/v1

================================================================================
ENDPOINT #11: GET /reports/heatmap - Geolocated Clusters Visualization
================================================================================

**Method:** GET
**URL:** http://localhost:5000/api/v1/reports/heatmap
**Authentication:** NOT REQUIRED (Public)
**Headers:**
  Content-Type: application/json

**Query Parameters (Optional):**
  - municipality_id: UUID (filter by municipality)
  - category_id: UUID (filter by category)

**Example URLs:**
  1. Basic (all reports):
     GET http://localhost:5000/api/v1/reports/heatmap

  2. Filter by municipality:
     GET http://localhost:5000/api/v1/reports/heatmap?municipality_id=02fa8116-f6c8-4f4e-b16e-7bfdab15d66a

  3. Filter by category:
     GET http://localhost:5000/api/v1/reports/heatmap?category_id=cbd20b7f-52cf-4220-8cd2-6c4b3c2c6ff7

**Expected Response (200 OK):**
{
  "clusters": [
    {
      "latitude": 36.8,
      "longitude": 10.18,
      "count": 3,
      "intensity": 1.0,
      "categories": {
        "pothole": 2,
        "traffic_sign_missing": 1
      }
    },
    {
      "latitude": 36.81,
      "longitude": 10.19,
      "count": 1,
      "intensity": 0.33,
      "categories": {
        "illegal_dumping": 1
      }
    }
  ],
  "total_reports": 4
}

**Key Response Fields:**
- clusters: Array of geospatial clusters
- latitude/longitude: Grid center point (0.01 degree grid)
- count: Number of reports in this cluster
- intensity: 0-1 scale (1.0 = highest density)
- categories: Breakdown of report categories in cluster
- total_reports: Total reports across all clusters

================================================================================
ENDPOINT #12: GET /reports/statistics - Public Statistics
================================================================================

**Method:** GET
**URL:** http://localhost:5000/api/v1/reports/statistics
**Authentication:** NOT REQUIRED (Public)
**Headers:**
  Content-Type: application/json

**Query Parameters (Optional):**
  - municipality_id: UUID (filter statistics for one municipality)

**Example URLs:**
  1. All statistics:
     GET http://localhost:5000/api/v1/reports/statistics

  2. Filter by municipality:
     GET http://localhost:5000/api/v1/reports/statistics?municipality_id=02fa8116-f6c8-4f4e-b16e-7bfdab15d66a

**Expected Response (200 OK):**
{
  "total_reports": 15,
  "resolved_count": 5,
  "pending_count": 8,
  "avg_resolution_time_hours": 48.5,
  "top_categories": [
    {
      "category": "pothole",
      "count": 5
    },
    {
      "category": "traffic_sign_missing",
      "count": 3
    },
    {
      "category": "illegal_dumping",
      "count": 2
    }
  ],
  "total_validations": 12
}

**Key Response Fields:**
- total_reports: Total reports filed
- resolved_count: Reports with RESOLVED status
- pending_count: Reports still open (RECEIVED, VALIDATED, ASSIGNED, IN_PROGRESS)
- avg_resolution_time_hours: Average hours from creation to resolution
- top_categories: Most common report categories
- total_validations: Total crowd-verification confirmations

================================================================================
ENDPOINT #15: GET /citizen/my-validations - My Crowd Validations History
================================================================================

**Method:** GET
**URL:** http://localhost:5000/api/v1/reports/citizen/my-validations
**Authentication:** REQUIRED (Bearer Token)
**Headers:**
  Content-Type: application/json
  Authorization: Bearer <JWT_TOKEN>

**Prerequisites:**
  1. You must be logged in as a citizen
  2. You must have validated at least one report (via /reports/<case_id>/confirm endpoint)

**Getting JWT Token:**
  1. Register: POST /api/v1/auth/register with email, password, full_name, home_municipality_id
  2. Verify Email: GET /api/v1/auth/verify-email with token from email
  3. Login: POST /api/v1/auth/login with email, password
  4. Copy the "access_token" from response

**Example Request:**
GET http://localhost:5000/api/v1/reports/citizen/my-validations
Headers:
  Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...

**Expected Response (200 OK):**
[
  {
    "case_id": "TUN-2025-12301939-6BCD2C",
    "title": "Graffiti on Public Wall",
    "description": "There is graffiti spray painted on the public wall",
    "municipality": "Tunis",
    "category": "damaged_park_bench",
    "status": "resolved",
    "created_at": "2025-12-30T19:39:06.725882",
    "validation_details": {
      "validator_name": "Test Citizen",
      "proof_photos": [
        {
          "url": "/media/photos/confirmation_photo.jpg",
          "type": "report",
          "storage_provider": "local",
          "created_at": "2025-12-30T19:40:00.370909Z"
        }
      ],
      "comment": "I can confirm this issue",
      "validated_at": "2025-12-30T19:40:00.370909Z",
      "previous_priority": 4.5,
      "new_priority": 5.2
    }
  }
]

**Key Response Fields:**
- case_id: Unique case identifier
- title/description/municipality/category/status: Report details
- validation_details: Your validation info (name, photos, comment, timestamp, priority impact)

================================================================================
ENDPOINT #16: GET /citizen/my-resolution-comments - My Resolution Comments
================================================================================

**Method:** GET
**URL:** http://localhost:5000/api/v1/reports/citizen/my-resolution-comments
**Authentication:** REQUIRED (Bearer Token)
**Headers:**
  Content-Type: application/json
  Authorization: Bearer <JWT_TOKEN>

**Prerequisites:**
  1. You must be logged in as a citizen
  2. You must have submitted at least one resolution comment (via /reports/<case_id>/resolve endpoint)

**Example Request:**
GET http://localhost:5000/api/v1/reports/citizen/my-resolution-comments
Headers:
  Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...

**Expected Response (200 OK):**
[
  {
    "case_id": "TUN-2025-12301939-6BCD2C",
    "title": "Graffiti on Public Wall",
    "description": "There is graffiti spray painted on the public wall",
    "municipality": "Tunis",
    "category": "damaged_park_bench",
    "status": "resolved",
    "created_at": "2025-12-30T19:39:06.725882",
    "resolution_details": {
      "submitter_name": "Test Citizen",
      "photos": [
        {
          "url": "/media/photos/resolution_photo.jpg",
          "type": "completion",
          "storage_provider": "local",
          "created_at": "2025-12-30T18:00:00.000000Z"
        }
      ],
      "comment": "The graffiti has been completely cleaned",
      "submitted_at": "2025-12-30T18:00:00.000000Z",
      "previous_priority": 5.2,
      "new_priority": 0.0
    }
  }
]

**Key Response Fields:**
- case_id: Unique case identifier
- title/description/municipality/category/status: Report details
- resolution_details: Your resolution submission (name, photos, comment, timestamp, priority change)

================================================================================
COMPLETE TESTING WORKFLOW
================================================================================

### STEP 1: Create Test Reports (Anonymous or Authenticated)
POST http://localhost:5000/api/v1/reports
{
  "title": "Test Pothole",
  "description": "Large pothole on main street",
  "municipality_id": "02fa8116-f6c8-4f4e-b16e-7bfdab15d66a",
  "category_id": "cbd20b7f-52cf-4220-8cd2-6c4b3c2c6ff7",
  "latitude": 36.8065,
  "longitude": 10.1815,
  "photos": [
    {
      "data": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAA1ADUDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAeEAACAQMEAwAAAAAAAAAAAAABAgADERIhMQRBUf/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgExUf/aAAwDAQACEQMRAD8AltJaxXkKABkQ/JsU34Mly9t/AMBvs7Y9dKmQ4YUAj+HqGjI/gxV5coTxN0D/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/AP/Z"
    }
  ],
  "captcha_token": "test"
}

### STEP 2: Test Heatmap (No Auth)
GET http://localhost:5000/api/v1/reports/heatmap
Expected: 200 with cluster data

### STEP 3: Test Statistics (No Auth)
GET http://localhost:5000/api/v1/reports/statistics
Expected: 200 with stats

### STEP 4: Validate a Report (As Citizen 1)
POST http://localhost:5000/api/v1/reports/<case_id>/confirm
Headers: Authorization: Bearer <CITIZEN_1_TOKEN>
{
  "photos": [
    {
      "data": "data:image/jpeg;base64,..."
    }
  ],
  "comment": "I can confirm this issue"
}
Expected: 200 with updated report

### STEP 5: Submit Resolution (As Citizen 2)
POST http://localhost:5000/api/v1/reports/<case_id>/resolve
Headers: Authorization: Bearer <CITIZEN_2_TOKEN>
{
  "photos": [
    {
      "data": "data:image/jpeg;base64,..."
    }
  ],
  "comment": "Issue has been resolved"
}
Expected: 200 with updated report

### STEP 6: Test My Validations (As Citizen 1)
GET http://localhost:5000/api/v1/reports/citizen/my-validations
Headers: Authorization: Bearer <CITIZEN_1_TOKEN>
Expected: 200 with array of validated reports

### STEP 7: Test My Resolution Comments (As Citizen 2)
GET http://localhost:5000/api/v1/reports/citizen/my-resolution-comments
Headers: Authorization: Bearer <CITIZEN_2_TOKEN>
Expected: 200 with array of resolution reports

================================================================================
COMMON RESPONSE CODES
================================================================================

✅ 200 OK - Request successful
✅ 201 CREATED - Report created successfully
❌ 400 BAD REQUEST - Invalid input data
❌ 401 UNAUTHORIZED - Missing or invalid JWT token
❌ 404 NOT FOUND - Report or resource not found
❌ 429 RATE LIMIT - Too many requests

================================================================================
NOTES FOR TESTING
================================================================================

1. Heatmap & Statistics are PUBLIC endpoints (no auth needed)
2. My-Validations & My-Resolution-Comments are PRIVATE (require auth)
3. Grid size for heatmap is 0.01 degrees (~1km at equator)
4. Intensity is 0-1 scale based on cluster density
5. Resolution time is calculated only for RESOLVED reports
6. My validations shows all reports where you were a validator
7. My resolution comments shows all reports where you submitted resolution

================================================================================
