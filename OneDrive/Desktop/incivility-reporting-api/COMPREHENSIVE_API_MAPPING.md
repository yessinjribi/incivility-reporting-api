# Comprehensive API Mapping - Incivility Reporting System

**Generated:** January 1, 2026  
**Purpose:** Complete endpoint mapping with inputs, outputs, authorization, and database operations

---

## Table of Contents
1. [Authentication Endpoints (auth.py)](#1-authentication-endpoints-authpy)
2. [Officials Management (officials.py)](#2-officials-management-officialspy)
3. [Reports/Incidents (reports.py)](#3-reportsincidents-reportspy)
4. [Mayors Endpoints (mayors.py)](#4-mayors-endpoints-mayorspy)
5. [Department Heads (department_heads.py)](#5-department-heads-department_headspy)
6. [Field Workers (workers.py)](#6-field-workers-workerspy)
7. [Cross-Endpoint Relationships](#7-cross-endpoint-relationships)

---

## 1. Authentication Endpoints (auth.py)

### 1.1 Citizen Registration
**Endpoint:** `POST /api/v1/auth/register`  
**Authorization:** Public  
**Input (Body):**
```json
{
  "email": "string (max 120 chars, email format, required)",
  "password": "string (min length from config, required)",
  "full_name": "string (max 100 chars, required)",
  "home_municipality_id": "UUID (required)",
  "verification_redirect_uri": "URL (optional)"
}
```
**Output:**
```json
{
  "message": "Verification email sent"
}
```
**Validation:**
- Password must contain: uppercase, lowercase, symbol
- Email must be unique
- Municipality must exist

**Database Operations:**
- `INSERT` into `citizens` table
- Password hashed with bcrypt
- Generates email verification token (UUID)
- Sets `verification_sent_at` timestamp

**Related Models:** `Citizen`, `Municipality`

---

### 1.2 Citizen Login
**Endpoint:** `POST /api/v1/auth/login`  
**Authorization:** Public  
**Input (Body):**
```json
{
  "email": "string (email format, required)",
  "password": "string (required)"
}
```
**Output:**
```json
{
  "access_token": "string (JWT)",
  "refresh_token": "string (JWT)"
}
```
**Validation:**
- Email must exist
- Password must match (bcrypt verification)
- Email must be verified (`verified=true`)

**Database Operations:**
- `SELECT` from `citizens` table
- Password comparison with bcrypt

**Related Models:** `Citizen`

---

### 1.3 Email Verification
**Endpoint:** `GET /api/v1/auth/verify-email`  
**Authorization:** Public  
**Input (Query Params):**
```
?token=<verification_token>&redirect_uri=<optional_url>
```
**Output:**
```json
{
  "message": "Email verified",
  "redirect_url": "string"
}
```
**Database Operations:**
- `SELECT` from `citizens` by `email_verification_token`
- `UPDATE` citizen: `verified=true`, clear token fields

**Related Models:** `Citizen`

---

### 1.4 Token Refresh
**Endpoint:** `POST /api/v1/auth/refresh`  
**Authorization:** JWT Refresh Token Required  
**Input:** JWT refresh token in Authorization header  
**Output:**
```json
{
  "access_token": "string (new JWT)",
  "refresh_token": "string (new JWT)"
}
```
**Database Operations:**
- No direct DB operations (JWT token verification)

---

## 2. Officials Management (officials.py)

### 2.1 Create Official (Invite)
**Endpoint:** `POST /api/v1/officials/invite`  
**Authorization:** JWT Required (SUPER_ADMIN, MAYOR, or DEPT_HEAD)  
**Input (Body):**
```json
{
  "email": "string (max 120 chars, email format, required)",
  "full_name": "string (max 100 chars, required)",
  "work_municipality_id": "UUID (required)",
  "department_key": "string (optional, required for dept heads/workers)",
  "is_department_head": "boolean (default: false)"
}
```
**Authorization Rules:**
- **SUPER_ADMIN:** Creates MAYOR only
  - Deletes previous mayor if exists
  - Deletes associated `DepartmentBudget` records
- **MAYOR:** Creates DEPT_HEAD or FIELD_WORKER
  - Must be in same municipality
  - Deletes previous dept head with same department_key if creating head
- **DEPT_HEAD:** Creates FIELD_WORKER only
  - Must be in same municipality and department
  - Cannot create other dept heads

**Output:**
```json
{
  "success": true,
  "message": "Mayor/Department Head/Worker account created. Verification email sent.",
  "official_id": "UUID",
  "email": "string",
  "role": "string"
}
```
**Database Operations:**
- `SELECT` from `municipality_officials` (check duplicates, find previous officials)
- `DELETE` previous official if applicable
- `DELETE` from `department_budgets` if replacing mayor/dept head
- `INSERT` into `municipality_officials`
- Generates email verification token

**Related Models:** `MunicipalityOfficial`, `Municipality`, `DepartmentBudget`

---

### 2.2 Official Authentication (Login/Set Password)
**Endpoint:** `POST /api/v1/officials/authenticate`  
**Authorization:** Public  
**Input (Body):**
```json
{
  "email": "string (email format, required)",
  "password": "string (required)"
}
```
**Scenarios:**
1. **Root Admin Login:** Hardcoded credentials check
2. **First Time Login:** Sets password, marks verified, returns tokens
3. **Subsequent Login:** Password verification, returns tokens

**Output:**
```json
{
  "success": true,
  "message": "Login successful",
  "access_token": "string (JWT)",
  "refresh_token": "string (JWT)",
  "official": {
    "id": "string",
    "email": "string",
    "full_name": "string",
    "role": "string",
    "department_key": "string | null"
  }
}
```
**Database Operations:**
- `SELECT` from `municipality_officials` by email
- `UPDATE` on first login: set password hash, `verified=true`, clear tokens
- Token expiration check (30 days)

**Related Models:** `MunicipalityOfficial`

---

### 2.3 Refresh Official Tokens
**Endpoint:** `POST /api/v1/officials/refresh`  
**Authorization:** Public (requires valid refresh token in body)  
**Input (Body):**
```json
{
  "refresh_token": "string (JWT, required)"
}
```
**Output:**
```json
{
  "success": true,
  "access_token": "string (new JWT)",
  "refresh_token": "string (new JWT)"
}
```
**Database Operations:**
- `SELECT` from `municipality_officials` by decoded identity

---

### 2.4 Set Home Municipality
**Endpoint:** `PATCH /api/v1/officials/home-municipality`  
**Authorization:** JWT Required (any authenticated official)  
**Input (Body):**
```json
{
  "home_municipality_id": "UUID (required)"
}
```
**Output:**
```json
{
  "success": true,
  "message": "Home municipality set successfully",
  "home_municipality_id": "UUID",
  "home_municipality": "string (name)"
}
```
**Database Operations:**
- `SELECT` from `municipalities`
- `UPDATE` `municipality_officials` set `home_municipality_id`

**Related Models:** `MunicipalityOfficial`, `Municipality`

---

### 2.5 Revoke Official Access
**Endpoint:** `POST /api/v1/officials/revoke-access`  
**Authorization:** JWT Required (SUPER_ADMIN, MAYOR, or DEPT_HEAD)  
**Input (Body):**
```json
{
  "official_id": "UUID (required)"
}
```
**Authorization Rules:**
- **SUPER_ADMIN:** Can revoke anyone
- **MAYOR:** Can revoke dept heads and workers in their municipality
- **DEPT_HEAD:** Can revoke workers in their department

**Output:**
```json
{
  "success": true,
  "message": "Access revoked for <name>",
  "revoked_official_id": "UUID"
}
```
**Validation:**
- Cannot revoke self

**Database Operations:**
- `DELETE` from `municipality_officials`

**Related Models:** `MunicipalityOfficial`

---

## 3. Reports/Incidents (reports.py)

### 3.1 Submit Report
**Endpoint:** `POST /api/v1/reports`  
**Authorization:** Optional JWT (can be anonymous or authenticated citizen)  
**Input (Body):**
```json
{
  "title": "string (max length from config, required)",
  "description": "string (max length from config, required)",
  "municipality_id": "UUID (required)",
  "category_id": "UUID (required)",
  "latitude": "float (-90 to 90, required)",
  "longitude": "float (-180 to 180, required)",
  "photos": [
    {
      "data": "string (base64 or data URI, required)",
      "filename": "string (optional)",
      "type": "string ('report' or 'completion', default: 'report')"
    }
  ],
  "captcha_token": "string (required)"
}
```
**Output:**
```json
{
  "case_id": "string (format: TUN-YYYY-MMDDHHMM-XXXXXX)",
  "status": "string",
  "department": "string",
  "category": "string",
  "municipality": "string",
  "priority_score": "float (0-10)",
  "severity": "integer",
  "created_at": "datetime",
  "photos": [],
  "title": "string",
  "description": "string",
  "latitude": "float",
  "longitude": "float",
  "reporter": {
    "type": "anonymous | citizen",
    "name": "string | null"
  }
}
```
**Validation:**
- Max photos per report (config setting)
- Captcha verification
- Municipality and category must exist
- Category must be active

**Database Operations:**
- `SELECT` from `municipalities`, `categories`
- Photo storage (file system)
- `INSERT` into `reports` table
- Priority score calculated dynamically

**Related Models:** `Report`, `Municipality`, `Category`, `Citizen`

---

### 3.2 List All Reports
**Endpoint:** `GET /api/v1/reports`  
**Authorization:** Public  
**Query Parameters:**
```
?governorate=<string>
&municipality_id=<UUID>
&municipality=<string>
```
**Output:**
```json
[
  {
    "case_id": "string",
    "title": "string",
    "description": "string",
    "photos": [],
    "latitude": "float",
    "longitude": "float",
    "status": "string",
    "municipality": "string",
    "severity": "integer",
    "reported_at": "datetime",
    "updated_at": "datetime",
    "reporter": {}
  }
]
```
**Database Operations:**
- `SELECT` from `reports` with filters
- `JOIN` with `municipalities`, `categories`, `citizens`
- Order by `created_at DESC`

---

### 3.3 Get User's Reports
**Endpoint:** `GET /api/v1/reports/me`  
**Authorization:** JWT Required (citizen)  
**Output:** Array of user's submitted reports  
**Database Operations:**
- `SELECT` from `reports` WHERE `reporter_citizen_id = <identity>`

---

### 3.4 Get Report Details
**Endpoint:** `GET /api/v1/reports/<case_id>`  
**Authorization:** Optional JWT  
**Output:**
```json
{
  "original_report": {
    "case_id": "string",
    "title": "string",
    "description": "string",
    "photos": [],
    "latitude": "float",
    "longitude": "float",
    "status": "string",
    "municipality": "string",
    "category": "string",
    "severity": "integer",
    "created_at": "datetime",
    "updated_at": "datetime",
    "reporter": {}
  },
  "confirmations": [
    {
      "validator_full_name": "string",
      "proof_photos": [],
      "created_at": "datetime"
    }
  ],
  "resolutions": [
    {
      "citizen_full_name": "string",
      "photos": [],
      "comment": "string",
      "created_at": "datetime"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `reports` by `case_id`
- Load relationships: `reporter_citizen`, `municipality`, `category`
- Parse JSON fields: `citizen_confirmations`, `resolution_submissions`

---

### 3.5 Confirm Report (Citizen Validation)
**Endpoint:** `POST /api/v1/reports/<case_id>/confirm`  
**Authorization:** JWT Required (citizen)  
**Input (Body):**
```json
{
  "photos": [
    {
      "data": "string (base64/data URI, required)",
      "filename": "string (optional)",
      "type": "string"
    }
  ],
  "description": "string (optional)",
  "comment": "string (optional)"
}
```
**Validation:**
- At least 1 photo required
- Max photos limit enforced
- Duplicate photo prevention (SHA-256 hash check)

**Output:** Composite report with confirmations  
**Database Operations:**
- `UPDATE` `reports`: append to `citizen_confirmations` JSON array
- Append photos to report's photo array
- Recalculate priority score (boost for confirmations)
- Photo storage and hash computation

**Priority Boost Formula:**
```
new_priority = base_priority + (confirmation_count * boost_increment)
capped at 10.0
```

---

### 3.6 Submit Resolution
**Endpoint:** `POST /api/v1/reports/<case_id>/resolve`  
**Authorization:** JWT Required (citizen)  
**Input (Body):**
```json
{
  "photos": [
    {
      "data": "string (required)",
      "filename": "string (optional)"
    }
  ],
  "comment": "string (required)"
}
```
**Validation:**
- At least 1 photo required
- Comment required
- Duplicate photo check

**Output:** Composite report  
**Database Operations:**
- `UPDATE` `reports`: append to `resolution_submissions` JSON array
- Reset priority score to config value
- Store resolution photos

---

### 3.7 Heatmap Data
**Endpoint:** `GET /api/v1/reports/heatmap`  
**Authorization:** Public  
**Query Parameters:**
```
?municipality_id=<UUID>
&category_id=<UUID>
```
**Output:**
```json
{
  "clusters": [
    {
      "latitude": "float",
      "longitude": "float",
      "count": "integer",
      "intensity": "float (0-1)",
      "categories": {
        "category_key": "count"
      }
    }
  ],
  "total_reports": "integer"
}
```
**Clustering Logic:**
- Grid-based clustering (0.01 degree ≈ 1km)
- Intensity normalized by max count

**Database Operations:**
- `SELECT` from `reports` (excludes ARCHIVED status)
- In-memory clustering algorithm

---

### 3.8 Public Statistics
**Endpoint:** `GET /api/v1/reports/statistics`  
**Authorization:** Public  
**Query Parameters:**
```
?municipality_id=<UUID>
```
**Output:**
```json
{
  "total_reports": "integer",
  "resolved_count": "integer",
  "pending_count": "integer",
  "avg_resolution_time_hours": "float | null",
  "top_categories": [
    {"category": "string", "count": "integer"}
  ],
  "total_validations": "integer"
}
```
**Database Operations:**
- Multiple `SELECT` queries with aggregations
- `JOIN` with `categories`
- Resolution time calculation from timestamps

---

### 3.9 Citizen's Validations
**Endpoint:** `GET /api/v1/reports/citizen/my-validations`  
**Authorization:** JWT Required (citizen)  
**Output:** Array of reports validated by citizen  
**Database Operations:**
- `SELECT` all `reports`
- Filter in-memory by `citizen_confirmations` JSON array

---

### 3.10 Citizen's Resolution Comments
**Endpoint:** `GET /api/v1/reports/citizen/my-resolution-comments`  
**Authorization:** JWT Required (citizen)  
**Output:** Array of reports with citizen's resolutions  
**Database Operations:**
- `SELECT` all `reports`
- Filter in-memory by `resolution_submissions` JSON array

---

## 4. Mayors Endpoints (mayors.py)

### 4.1 Dashboard Overview
**Endpoint:** `GET /api/v1/mayors/dashboard`  
**Authorization:** JWT Required (MAYOR role only)  
**Query Parameters:**
```
?period=<week|month|quarter|year> (default: month)
```
**Output:**
```json
{
  "municipality": {
    "id": "UUID",
    "name": "string"
  },
  "period": "string",
  "incidents": {
    "total": "integer",
    "current_period": "integer",
    "previous_period": "integer",
    "change_percentage": "float",
    "by_status": {
      "received": "integer",
      "validated": "integer",
      "assigned": "integer",
      "in_progress": "integer",
      "resolved": "integer",
      "archived": "integer"
    },
    "high_priority": "integer (score >= 8)",
    "critical": "integer (score >= 9.5)",
    "average_resolution_hours": "float"
  },
  "budget": {
    "total_allocated": "float",
    "total_spent": "float",
    "remaining": "float",
    "usage_percentage": "float",
    "alert_level": "normal | warning | critical",
    "departments_at_risk": "integer"
  },
  "resources": {
    "total_on_hand": "integer",
    "allocated": "integer",
    "available": "integer",
    "utilization_rate": "float",
    "critically_low": "integer"
  },
  "pending_actions": {
    "total_requests": "integer",
    "urgent_reports": "integer (priority >= 9)",
    "departments_with_alerts": "integer"
  },
  "top_categories": [
    {"category": "string", "count": "integer"}
  ],
  "last_updated": "datetime"
}
```
**Database Operations:**
- `SELECT` from `reports` with period filters
- `SELECT` from `department_budgets` WHERE `is_active=true`
- `SELECT` from `municipality_resource_inventory`
- `SELECT` from `resource_requests` WHERE `status=PENDING`
- Multiple aggregations and calculations

**Related Models:** `Report`, `DepartmentBudget`, `MunicipalityResourceInventory`, `ResourceRequest`

---

### 4.2 Analytics Details
**Endpoint:** `GET /api/v1/mayors/analytics/details`  
**Authorization:** JWT Required (MAYOR)  
**Query Parameters:**
```
?period=<week|month|quarter|year>
&include_suggestions=<true|false> (default: true)
```
**Output:**
```json
{
  "period": "string",
  "report_analytics": {
    "by_category": [
      {
        "category": "string",
        "count": "integer",
        "percentage": "float",
        "avg_priority": "float",
        "avg_resolution_hours": "float"
      }
    ],
    "by_department": [...],
    "priority_distribution": [
      {"priority_score": "integer", "count": "integer"}
    ],
    "resolution_rate": "float"
  },
  "budget_analytics": {
    "by_department": [
      {
        "department": "string",
        "allocated": "float",
        "spent": "float",
        "remaining": "float",
        "usage_percentage": "float",
        "quarterly": {
          "q1": {"allocated": "float", "spent": "float"},
          "q2": {...},
          "q3": {...},
          "q4": {...}
        },
        "alert_status": "normal | warning | critical"
      }
    ],
    "total_allocated": "float",
    "total_spent": "float",
    "total_remaining": "float"
  },
  "resource_analytics": {
    "by_type": [
      {
        "type": "string",
        "count": "integer",
        "on_hand": "integer",
        "allocated": "integer",
        "available": "integer",
        "utilization_rate": "float"
      }
    ],
    "top_utilized": [
      {
        "resource_id": "UUID",
        "resource_name": "string",
        "on_hand": "integer",
        "allocated": "integer",
        "utilization_rate": "float",
        "alert": "low_stock | null"
      }
    ]
  },
  "map_data": {
    "incidents": [
      {
        "latitude": "float",
        "longitude": "float",
        "priority_score": "float",
        "category": "string",
        "status": "string",
        "case_id": "string"
      }
    ],
    "hotspots": [
      {
        "latitude": "float",
        "longitude": "float",
        "incident_count": "integer",
        "avg_priority": "float",
        "severity": "high | medium | low"
      }
    ]
  },
  "suggestions": [
    {
      "type": "recurring_issue",
      "severity": "high | medium",
      "location": {"latitude": "float", "longitude": "float"},
      "category": "string",
      "category_key": "string",
      "report_count": "integer",
      "average_priority": "float",
      "message": "string",
      "recommendation": "string"
    }
  ],
  "generated_at": "datetime"
}
```
**AI Suggestions Algorithm:**
- Groups reports by location (100m radius) and category
- Flags clusters with 5+ reports as recurring issues
- Generates category-specific recommendations
- Severity based on report count thresholds

**Database Operations:**
- Extensive `SELECT` queries with `JOIN`s
- In-memory aggregation and clustering
- Category/department statistics

---

### 4.3 List Reports (Mayor View)
**Endpoint:** `GET /api/v1/mayors/reports`  
**Authorization:** JWT Required (MAYOR)  
**Query Parameters:**
```
?status=<string>
&priority_min=<float>
&category=<string>
&period=<week|month|quarter|year>
&page=<integer> (default: 1)
&per_page=<integer> (default: 50)
```
**Output:**
```json
{
  "reports": [
    {
      "case_id": "string",
      "title": "string",
      "description": "string",
      "category": "string",
      "category_key": "string",
      "status": "string",
      "priority_score": "float",
      "severity": "integer",
      "location": {"latitude": "float", "longitude": "float"},
      "assigned_to": "string | null",
      "created_at": "datetime",
      "resolved_at": "datetime | null"
    }
  ],
  "pagination": {
    "page": "integer",
    "per_page": "integer",
    "total": "integer",
    "pages": "integer",
    "has_next": "boolean",
    "has_prev": "boolean"
  }
}
```
**Database Operations:**
- `SELECT` from `reports` with filters
- Order by `priority_score DESC, created_at DESC`
- Pagination support

---

### 4.4 Report Details (Mayor View)
**Endpoint:** `GET /api/v1/mayors/reports/<report_id>`  
**Authorization:** JWT Required (MAYOR)  
**Output:** Comprehensive report details with assignment, photos, validations, resolutions, status history  
**Database Operations:**
- `SELECT` from `reports` WHERE `case_id=<report_id>` AND `municipality_id=<mayor's municipality>`
- Load all relationships

---

### 4.5 Boost Report Priority
**Endpoint:** `POST /api/v1/mayors/reports/<report_id>/boost-priority`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "reason": "string (optional)"
}
```
**Output:**
```json
{
  "message": "Priority boosted successfully",
  "case_id": "string",
  "old_priority": "float",
  "new_priority": "float",
  "boost_amount": 3.0
}
```
**Database Operations:**
- `UPDATE` `reports`: add 3.0 to `manual_priority_boost`, recalculate `priority_score` (capped at 10.0)
- Append boost entry to `status_history` JSON array

---

### 4.6 List Department Budgets
**Endpoint:** `GET /api/v1/mayors/budget`  
**Authorization:** JWT Required (MAYOR)  
**Output:**
```json
{
  "budgets": [
    {
      "id": "UUID",
      "department": "string",
      "department_head": "string",
      "fiscal_year": "integer",
      "allocated": "float",
      "spent": "float",
      "remaining": "float",
      "usage_percentage": "float",
      "alert_status": "normal | warning | critical",
      "quarterly": {
        "q1": {"allocated": "float", "spent": "float"},
        "q2": {...},
        "q3": {...},
        "q4": {...}
      }
    }
  ],
  "summary": {
    "total_allocated": "float",
    "total_spent": "float",
    "total_remaining": "float"
  }
}
```
**Database Operations:**
- `SELECT` from `department_budgets` WHERE `is_active=true`

---

### 4.7 Budget Analytics
**Endpoint:** `GET /api/v1/mayors/budget/analytics`  
**Authorization:** JWT Required (MAYOR)  
**Output:**
```json
{
  "department_efficiency": [
    {
      "department": "string",
      "spent": "float",
      "resolved_incidents": "integer",
      "cost_per_incident": "float",
      "efficiency_score": "float (incidents per 1000 units spent)"
    }
  ],
  "total_efficiency": {
    "total_spent": "float",
    "total_resolved": "integer",
    "avg_cost_per_incident": "float"
  },
  "alerts": [
    {
      "department": "string",
      "alert_level": "warning | critical",
      "usage_percentage": "float",
      "remaining": "float",
      "message": "string"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `department_budgets`, `reports`, `categories`
- `JOIN` to match department to resolved incidents
- Calculate efficiency metrics

---

### 4.8 Update Department Budget
**Endpoint:** `PUT /api/v1/mayors/budget/departments/<dept_key>`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "allocated_budget": "float (required)",
  "q1_allocated": "float (optional)",
  "q2_allocated": "float (optional)",
  "q3_allocated": "float (optional)",
  "q4_allocated": "float (optional)",
  "notes": "string (optional)"
}
```
**Output:**
```json
{
  "message": "Budget updated successfully",
  "department": "string",
  "allocated_budget": "float",
  "remaining_budget": "float"
}
```
**Database Operations:**
- Find or create `department_budgets` for current fiscal year
- `UPDATE` budget allocation fields

---

### 4.9 Budget Alerts for Department
**Endpoint:** `GET /api/v1/mayors/budget/departments/<dept_key>/alerts`  
**Authorization:** JWT Required (MAYOR)  
**Output:**
```json
{
  "department": "string",
  "alerts": [
    {
      "level": "warning | critical",
      "type": "budget_depleted | budget_warning | quarterly_overspend | budget_projection",
      "message": "string",
      "remaining": "float (optional)",
      "action": "string (optional)",
      "quarter": "integer (optional)",
      "projected_date": "datetime (optional)",
      "daily_burn_rate": "float (optional)"
    }
  ],
  "budget_summary": {
    "allocated": "float",
    "spent": "float",
    "remaining": "float",
    "usage_percentage": "float"
  }
}
```
**Alert Logic:**
- Critical: > 90% spent
- Warning: > 75% spent
- Quarterly overspend: > 90% of quarterly allocation spent
- Budget depletion projection: estimates days until funds run out

---

### 4.10 List Resources Inventory
**Endpoint:** `GET /api/v1/mayors/resources`  
**Authorization:** JWT Required (MAYOR)  
**Query Parameters:**
```
?type=<garbage_truck|equipment|consumable>
&low_stock=<true|false>
```
**Output:**
```json
{
  "resources": [
    {
      "id": "UUID | null",
      "resource_id": "UUID",
      "name": "string",
      "name_fr": "string",
      "type": "string",
      "unit": "string",
      "quantity_on_hand": "integer",
      "quantity_allocated": "integer",
      "quantity_available": "integer",
      "utilization_rate": "float",
      "is_available": "boolean",
      "alert": "low_stock | null",
      "unit_cost": "float"
    }
  ],
  "summary": {
    "total_resources": "integer",
    "total_on_hand": "integer",
    "total_allocated": "integer",
    "total_available": "integer",
    "low_stock_count": "integer"
  }
}
```
**Note:** Returns ALL resources from master catalog. Inventory levels default to 0 if not set by mayor.

**Database Operations:**
- `SELECT` all from `resources` table (master catalog)
- `SELECT` from `municipality_resource_inventory` for municipality
- Merge data in-memory

---

### 4.11 Resource Details
**Endpoint:** `GET /api/v1/mayors/resources/<resource_id>`  
**Authorization:** JWT Required (MAYOR)  
**Output:**
```json
{
  "resource": {
    "id": "UUID",
    "name": "string",
    "name_fr": "string",
    "description": "string",
    "type": "string",
    "unit": "string",
    "unit_cost": "float",
    "is_vehicle": "boolean"
  },
  "inventory": {
    "quantity_on_hand": "integer",
    "quantity_allocated": "integer",
    "quantity_available": "integer",
    "utilization_rate": "float",
    "is_available": "boolean",
    "notes": "string"
  },
  "usage_history": [
    {
      "report_id": "string",
      "quantity_used": "integer",
      "used_at": "datetime"
    }
  ],
  "alerts": [
    {
      "level": "critical | warning",
      "message": "string"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `municipality_resource_inventory`
- `JOIN` with `resources`, `incident_resource_usage`, `reports`

---

### 4.12 Update Resource Inventory
**Endpoint:** `PUT /api/v1/mayors/resources/<resource_id>`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "quantity_on_hand": "integer (required)",
  "notes": "string (optional)"
}
```
**Output:**
```json
{
  "message": "Resource inventory updated successfully",
  "resource_id": "UUID",
  "quantity_on_hand": "integer",
  "quantity_available": "integer"
}
```
**Database Operations:**
- `UPDATE` `municipality_resource_inventory`
- Recalculate `quantity_available = quantity_on_hand - quantity_allocated`

---

### 4.13 Allocate Resources to Incident
**Endpoint:** `POST /api/v1/mayors/resources/allocate`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "case_id": "string (required)",
  "use_defaults": "boolean (default: true)",
  "resources": [
    {
      "resource_id": "UUID",
      "quantity": "integer"
    }
  ]
}
```
**Logic:**
- If `use_defaults=true`: fetch from `incident_category_resource_requirement` table
- Manual resources override defaults

**Output:**
```json
{
  "message": "Resources allocated successfully",
  "case_id": "string",
  "allocated": [
    {
      "resource_id": "UUID",
      "resource_name": "string",
      "quantity": "integer"
    }
  ],
  "errors": [
    {
      "resource_id": "UUID",
      "resource_name": "string",
      "error": "string"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `reports`, `incident_category_resource_requirement`, `municipality_resource_inventory`
- `UPDATE` inventory: increment `quantity_allocated`, decrement `quantity_available`
- `INSERT` into `incident_resource_usage`

**Related Models:** `Report`, `MunicipalityResourceInventory`, `IncidentResourceUsage`, `IncidentCategoryResourceRequirement`

---

### 4.14 List Requests
**Endpoint:** `GET /api/v1/mayors/requests`  
**Authorization:** JWT Required (MAYOR)  
**Query Parameters:**
```
?status=<pending|approved|denied>
&type=<resource|maintenance|budget>
&department=<string>
```
**Output:**
```json
{
  "requests": [
    {
      "id": "UUID",
      "type": "resource | maintenance | budget",
      "department": "string",
      "department_head": "string",
      "status": "pending | approved | denied",
      "resource_id": "UUID | null",
      "resource_name": "string | null",
      "requested_quantity": "integer | null",
      "requested_budget_amount": "float | null",
      "budget_justification": "string | null",
      "maintenance_description": "string | null",
      "estimated_cost": "float | null",
      "description": "string",
      "created_at": "datetime",
      "approved_at": "datetime | null"
    }
  ],
  "summary": {
    "total": "integer",
    "pending": "integer",
    "approved": "integer",
    "denied": "integer"
  }
}
```
**Database Operations:**
- `SELECT` from `resource_requests` with filters

---

### 4.15 Approve Request
**Endpoint:** `POST /api/v1/mayors/requests/<request_id>/approve`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "notes": "string (optional)"
}
```
**Output:**
```json
{
  "message": "Request approved successfully",
  "request_id": "UUID",
  "type": "string",
  "approved_at": "datetime"
}
```
**Database Operations:**
- `UPDATE` `resource_requests`: set `status=APPROVED`, `approved_by`, `approval_notes`, `approved_at`
- **If BUDGET request:** `UPDATE` `department_budgets` add to `allocated_budget`
- **If RESOURCE request:** `UPDATE` `municipality_resource_inventory` add to `quantity_on_hand` and `quantity_available`

---

### 4.16 Deny Request
**Endpoint:** `POST /api/v1/mayors/requests/<request_id>/deny`  
**Authorization:** JWT Required (MAYOR)  
**Input (Body):**
```json
{
  "notes": "string (optional)"
}
```
**Output:**
```json
{
  "message": "Request denied",
  "request_id": "UUID",
  "type": "string",
  "denied_at": "datetime"
}
```
**Database Operations:**
- `UPDATE` `resource_requests`: set `status=DENIED`, approval fields

---

## 5. Department Heads (department_heads.py)

### 5.1 List Department Incidents
**Endpoint:** `GET /api/v1/dept-heads/incidents`  
**Authorization:** JWT Required (DEPT_HEAD role only)  
**Output:**
```json
{
  "count": "integer",
  "incidents": [
    {
      "case_id": "string",
      "title": "string",
      "status": "string",
      "severity": "integer",
      "priority_score": "float",
      "location": {"lat": "float", "lng": "float"},
      "created_at": "datetime"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `reports` filtered by municipality and department (via category)

---

### 5.2 Incident Details
**Endpoint:** `GET /api/v1/dept-heads/incidents/<case_id>`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Output:**
```json
{
  "case_id": "string",
  "title": "string",
  "description": "string",
  "status": "string",
  "severity": "integer",
  "priority_score": "float",
  "location": {"latitude": "float", "longitude": "float"},
  "reporter": {
    "type": "string",
    "is_official": "boolean"
  },
  "assigned_to": {
    "id": "UUID",
    "name": "string"
  } | null,
  "resources_used": [
    {
      "resource_id": "UUID",
      "resource_name": "string",
      "quantity": "integer",
      "unit": "string",
      "cost": "float",
      "usage_date": "datetime"
    }
  ],
  "total_cost": "float",
  "created_at": "datetime",
  "resolved_at": "datetime | null"
}
```
**Database Operations:**
- `SELECT` from `reports` by `case_id`
- `SELECT` from `incident_resource_usage`

---

### 5.3 Assign Incident to Worker
**Endpoint:** `POST /api/v1/dept-heads/incidents/<case_id>/assign`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Input (Body):**
```json
{
  "worker_id": "UUID (required)"
}
```
**Validation:**
- Worker must be in same municipality and department
- Worker must have FIELD_WORKER role

**Output:**
```json
{
  "message": "Incident assigned successfully",
  "case_id": "string",
  "assigned_to": "string (worker name)",
  "assigned_at": "datetime"
}
```
**Database Operations:**
- `SELECT` from `municipality_officials` to verify worker
- `UPDATE` `reports`: set `assigned_to_official_id`, `assigned_by_official_id`, `status=ASSIGNED`

---

### 5.4 Request Priority Boost
**Endpoint:** `POST /api/v1/dept-heads/incidents/<case_id>/priority-boost`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Input (Body):**
```json
{
  "reason": "string (required)",
  "boost_amount": "float (default: 1.0)"
}
```
**Output:**
```json
{
  "message": "Priority boost requested",
  "case_id": "string",
  "previous_priority": "float",
  "new_priority": "float"
}
```
**Note:** Stored as pending request (mayor approves)

**Database Operations:**
- `UPDATE` `reports`: set `manual_priority_boost`
- Append to `status_history` JSON array

---

### 5.5 Add Notes to Incident
**Endpoint:** `POST /api/v1/dept-heads/incidents/<case_id>/notes`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Input (Body):**
```json
{
  "notes": "string (required)"
}
```
**Output:**
```json
{
  "message": "Notes added successfully",
  "case_id": "string"
}
```
**Database Operations:**
- `UPDATE` `reports`: append to `status_history` JSON array

---

### 5.6 Department Analytics
**Endpoint:** `GET /api/v1/dept-heads/analytics/department`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Output:**
```json
{
  "total_incidents": "integer",
  "status_breakdown": {
    "received": "integer",
    "assigned": "integer",
    ...
  },
  "average_resolution_hours": "float | null",
  "high_priority_count": "integer (severity >= 7)"
}
```
**Database Operations:**
- `SELECT` from `reports`
- Calculate aggregations in-memory

---

### 5.7 Resource Usage Analytics
**Endpoint:** `GET /api/v1/dept-heads/analytics/resource-usage`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Output:**
```json
{
  "total_cost": "float",
  "resource_breakdown": {
    "resource_id": {
      "resource_name": "string",
      "quantity_total": "integer",
      "cost_total": "float",
      "usage_count": "integer"
    }
  },
  "most_used": {
    "resource_id": "...",
    "data": {...}
  } | null
}
```
**Database Operations:**
- `SELECT` from `incident_resource_usage` filtered by department incidents

---

### 5.8 Budget Analytics
**Endpoint:** `GET /api/v1/dept-heads/analytics/budget`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Output:**
```json
{
  "fiscal_year": "integer",
  "allocated_budget": "float",
  "spent_budget": "float",
  "remaining_budget": "float",
  "usage_percentage": "float",
  "alert_level": "string",
  "quarterly_breakdown": {
    "q1": {"allocated": "float", "spent": "float"},
    "q2": {...},
    "q3": {...},
    "q4": {...}
  }
}
```
**Database Operations:**
- `SELECT` from `department_budgets` for current year

---

### 5.9 List Resource Requests
**Endpoint:** `GET /api/v1/dept-heads/resource-requests`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Output:**
```json
{
  "count": "integer",
  "requests": [
    {
      "id": "UUID",
      "request_type": "resource | maintenance",
      "status": "pending | approved | denied",
      "resource": "string | null",
      "quantity": "integer",
      "estimated_cost": "float",
      "created_at": "datetime",
      "approved_at": "datetime | null"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `resource_requests` WHERE `department_head_id=<current user>`

---

### 5.10 Create Resource Request
**Endpoint:** `POST /api/v1/dept-heads/resource-requests`  
**Authorization:** JWT Required (DEPT_HEAD)  
**Input (Body):**
```json
{
  "request_type": "resource | maintenance (required)",
  "resource_id": "UUID (required for both)",
  "requested_quantity": "integer (required for resource type)",
  "maintenance_description": "string (required for maintenance)",
  "estimated_cost": "float (optional)"
}
```
**Validation:**
- Resource must exist in master catalog
- Resource must be in municipality inventory
- Resource must be available
- For resource requests: sufficient quantity must be available

**Output:**
```json
{
  "message": "Request submitted successfully",
  "request_id": "UUID",
  "status": "pending"
}
```
**Database Operations:**
- `SELECT` from `resources`, `municipality_resource_inventory`
- `INSERT` into `resource_requests` with `status=PENDING`

---

## 6. Field Workers (workers.py)

### 6.1 List Tasks
**Endpoint:** `GET /api/v1/workers/tasks`  
**Authorization:** JWT Required (FIELD_WORKER role only)  
**Output:**
```json
{
  "count": "integer",
  "tasks": [
    {
      "case_id": "string",
      "title": "string",
      "description": "string",
      "status": "string",
      "latitude": "float",
      "longitude": "float",
      "severity": "integer",
      "priority_score": "float",
      "category": {
        "id": "UUID",
        "name": "string"
      },
      "location": {"lat": "float", "lng": "float"},
      "created_at": "datetime",
      "assigned_at": "datetime"
    }
  ]
}
```
**Database Operations:**
- `SELECT` from `reports` WHERE `assigned_to_official_id=<current worker>`

---

### 6.2 Task Details
**Endpoint:** `GET /api/v1/workers/tasks/<case_id>`  
**Authorization:** JWT Required (FIELD_WORKER)  
**Validation:** Task must be assigned to current worker

**Output:**
```json
{
  "case_id": "string",
  "title": "string",
  "description": "string",
  "status": "string",
  "latitude": "float",
  "longitude": "float",
  "severity": "integer",
  "priority_score": "float",
  "reporter_type": "string",
  "photos": [],
  "resource_usage": [
    {
      "resource_id": "UUID",
      "resource_name": "string",
      "quantity_used": "integer",
      "usage_date": "datetime",
      "notes": "string"
    }
  ],
  "created_at": "datetime",
  "assigned_at": "datetime"
}
```
**Database Operations:**
- `SELECT` from `reports`, `incident_resource_usage`

---

### 6.3 Update Task Status
**Endpoint:** `PATCH /api/v1/workers/tasks/<case_id>/status`  
**Authorization:** JWT Required (FIELD_WORKER)  
**Input (Body):**
```json
{
  "status": "string (ReportStatus enum value, required)"
}
```
**Output:**
```json
{
  "message": "Task status updated",
  "case_id": "string",
  "status": "string",
  "updated_at": "datetime"
}
```
**Special Logic:**
- If status = RESOLVED: sets `resolved_by_official_id` and `resolved_at` timestamp

**Database Operations:**
- `UPDATE` `reports`: change `status`, potentially `resolved_by_official_id`, `resolved_at`

---

### 6.4 Submit Resolution
**Endpoint:** `POST /api/v1/workers/tasks/<case_id>/resolution`  
**Authorization:** JWT Required (FIELD_WORKER)  
**Input (Body):**
```json
{
  "description": "string (optional)",
  "photos": [
    {
      "data": "string (base64/data URI)",
      "filename": "string (optional)"
    }
  ],
  "resources_used": [
    {
      "resource_id": "UUID",
      "quantity_used": "integer",
      "notes": "string (optional)"
    }
  ]
}
```
**Output:**
```json
{
  "message": "Resolution submitted successfully",
  "case_id": "string",
  "status": "resolved",
  "resolved_at": "datetime"
}
```
**Database Operations:**
- `UPDATE` `reports`: append photos, update description, set `status=RESOLVED`, `resolved_by_official_id`, `resolved_at`
- `SELECT` from `resources`, `municipality_resource_inventory`
- `UPDATE` inventory: decrement `quantity_allocated` and `quantity_on_hand`, recalculate `quantity_available`
- `UPDATE` or `INSERT` into `incident_resource_usage`

**Resource Tracking:**
- Updates inventory levels (removes allocated quantity)
- Records actual usage with cost calculation
- Creates or updates usage records

---

## 7. Cross-Endpoint Relationships

### 7.1 Report Lifecycle Flow

```
1. Citizen submits report (POST /api/v1/reports)
   ↓
2. Mayor views in dashboard (GET /api/v1/mayors/dashboard)
   ↓
3. Mayor may boost priority (POST /api/v1/mayors/reports/<id>/boost-priority)
   ↓
4. Mayor allocates resources (POST /api/v1/mayors/resources/allocate)
   ↓
5. Department Head assigns to worker (POST /api/v1/dept-heads/incidents/<id>/assign)
   ↓
6. Worker views task (GET /api/v1/workers/tasks/<id>)
   ↓
7. Worker updates status (PATCH /api/v1/workers/tasks/<id>/status)
   ↓
8. Worker submits resolution (POST /api/v1/workers/tasks/<id>/resolution)
   ↓
9. Citizen views resolution (GET /api/v1/reports/<case_id>)
   ↓
10. Optional: Citizen confirms issue resolved (POST /api/v1/reports/<case_id>/resolve)
```

---

### 7.2 Official Hierarchy Flow

```
Root Admin (hardcoded credentials)
  ↓ (POST /api/v1/officials/invite)
Mayor
  ↓ (POST /api/v1/officials/invite, is_department_head=true)
Department Head
  ↓ (POST /api/v1/officials/invite, is_department_head=false)
Field Worker
```

**Authority Matrix:**
| Role | Can Create | Can Revoke |
|------|-----------|-----------|
| SUPER_ADMIN | MAYOR | Anyone |
| MAYOR | DEPT_HEAD, FIELD_WORKER | DEPT_HEAD, FIELD_WORKER (same municipality) |
| DEPT_HEAD | FIELD_WORKER | FIELD_WORKER (same department) |

---

### 7.3 Resource Management Flow

```
1. Mayor sets inventory (PUT /api/v1/mayors/resources/<id>)
   → Updates municipality_resource_inventory.quantity_on_hand
   
2. Department Head requests resources (POST /api/v1/dept-heads/resource-requests)
   → Creates resource_requests with status=PENDING
   
3. Mayor approves request (POST /api/v1/mayors/requests/<id>/approve)
   → Updates resource_requests.status = APPROVED
   → Updates municipality_resource_inventory (adds quantity)
   
4. Mayor allocates to incident (POST /api/v1/mayors/resources/allocate)
   → Creates incident_resource_usage
   → Updates inventory: quantity_allocated += X, quantity_available -= X
   
5. Worker uses resources (POST /api/v1/workers/tasks/<id>/resolution)
   → Updates incident_resource_usage with actual usage
   → Updates inventory: quantity_on_hand -= X, quantity_allocated -= X
```

---

### 7.4 Budget Management Flow

```
1. Mayor allocates budget (PUT /api/v1/mayors/budget/departments/<dept>)
   → Creates/updates department_budgets.allocated_budget
   
2. Department Head views budget (GET /api/v1/dept-heads/analytics/budget)
   → Reads department_budgets
   
3. Resource usage consumes budget
   → incident_resource_usage.cost calculated
   → Aggregated in analytics endpoints
   
4. Mayor monitors alerts (GET /api/v1/mayors/budget/departments/<dept>/alerts)
   → Calculates usage percentage
   → Generates warnings/critical alerts
```

---

### 7.5 Priority Score Calculations

**Base Priority Formula:**
```python
severity_weight = Config.REPORT_SEVERITY_WEIGHT  # default: 1.0
recency_weight = Config.REPORT_RECENCY_WEIGHT    # default: 1.0
decay_hours = Config.REPORT_RECENCY_DECAY_HOURS  # default: 1.0

hours_since_creation = (now - created_at).total_seconds() / 3600
recency_factor = 1.0 / ((hours_since_creation / decay_hours) + 1.0)

raw_score = (severity * severity_weight) + (recency_factor * recency_weight)
raw_score += manual_priority_boost * Config.REPORT_MANUAL_PRIORITY_BOOST_WEIGHT

priority_score = max(0.0, min(raw_score, 10.0))  # Capped 0-10
```

**Citizen Confirmation Boost:**
```python
base_priority = calculate_priority_score(report)
boost_per_confirmation = Config.REPORT_CROWD_VALIDATION_BOOST_INCREMENT  # default: 0.5
confirmation_count = len(report.citizen_confirmations)

boosted_priority = base_priority + (confirmation_count * boost_per_confirmation)
final_priority = min(10.0, boosted_priority)
```

**Resolution Submission:**
```python
# When citizen submits resolution, priority resets
new_priority = Config.REPORT_RESOLUTION_PRIORITY_RESET  # default: 2.0
```

**Mayor Manual Boost:**
```python
# Each boost adds +3.0
current_priority = report.priority_score
new_priority = min(10.0, current_priority + 3.0)
report.manual_priority_boost += 3.0
```

---

### 7.6 Authentication & Authorization Summary

| Endpoint Pattern | Auth Type | Roles Allowed | Notes |
|-----------------|-----------|---------------|-------|
| `/api/v1/auth/*` | Public / Optional JWT | Any / Citizen | Registration, login, verification |
| `/api/v1/officials/*` | Public / JWT | Any / Officials | Official management |
| `/api/v1/reports` (POST) | Optional JWT | Any / Citizen | Can be anonymous |
| `/api/v1/reports` (GET) | Public | Any | List reports |
| `/api/v1/reports/me` | JWT | Citizen | User's reports |
| `/api/v1/reports/<id>/confirm` | JWT | Citizen | Validate report |
| `/api/v1/reports/<id>/resolve` | JWT | Citizen | Submit resolution |
| `/api/v1/mayors/*` | JWT | MAYOR | Municipality management |
| `/api/v1/dept-heads/*` | JWT | DEPT_HEAD | Department operations |
| `/api/v1/workers/*` | JWT | FIELD_WORKER | Task execution |

---

### 7.7 Database Schema Relationships

**Core Tables:**
- `citizens` → Reports reporter
- `municipalities` → Geographic entities
- `municipality_officials` → Staff hierarchy
- `categories` → Report classification
- `reports` → Incident records

**Resource Management:**
- `resources` (master catalog) → `municipality_resource_inventory` → `incident_resource_usage`
- `incident_category_resource_requirement` → Defines defaults per category

**Budget Tracking:**
- `department_budgets` → Links municipality + department head + fiscal year
- Quarterly tracking: `q1_allocated`, `q1_spent`, etc.

**Request System:**
- `resource_requests` → Department heads request resources/maintenance/budget
- Links to `municipality_officials` (requester), `resources`, approval workflow

**JSON Fields in Reports:**
- `photos`: Array of photo metadata
- `citizen_confirmations`: Array of validation entries
- `resolution_submissions`: Array of resolution comments
- `status_history`: Audit trail array

---

### 7.8 Key Configuration Values

Referenced throughout the codebase:

```python
Config.MIN_PASSWORD_LENGTH                          # Password validation
Config.MAX_TITLE_LENGTH                             # Report title limit
Config.MAX_DESCRIPTION_LENGTH                       # Description limit
Config.MAX_PHOTOS_PER_REPORT                        # Photo upload limit
Config.ACCESS_TOKEN_LIFETIME_MINUTES                # JWT expiration
Config.REPORT_DEFAULT_SEVERITY                      # Default severity: 3
Config.REPORT_SEVERITY_WEIGHT                       # Priority calc: 1.0
Config.REPORT_RECENCY_WEIGHT                        # Priority calc: 1.0
Config.REPORT_RECENCY_DECAY_HOURS                   # Priority decay: 1.0
Config.REPORT_CROWD_VALIDATION_BOOST_INCREMENT      # Confirmation boost: 0.5
Config.REPORT_RESOLUTION_PRIORITY_RESET             # Reset value: 2.0
Config.REPORT_MANUAL_PRIORITY_BOOST_WEIGHT          # Manual boost weight: 1.0
Config.EMAIL_VERIFICATION_REDIRECT_URL              # Default redirect
Config.PHOTO_UPLOAD_PATH                            # Storage path
```

---

## Summary Statistics

**Total Endpoints:** 52

**By File:**
- auth.py: 4 endpoints
- officials.py: 5 endpoints
- reports.py: 10 endpoints
- mayors.py: 16 endpoints
- department_heads.py: 10 endpoints
- workers.py: 4 endpoints

**By Authorization:**
- Public: 7 endpoints
- Optional JWT: 3 endpoints
- Citizen JWT: 7 endpoints
- Official JWT: 35 endpoints
  - MAYOR: 16 endpoints
  - DEPT_HEAD: 10 endpoints
  - FIELD_WORKER: 4 endpoints
  - SUPER_ADMIN: 1 endpoint (via invite)

**HTTP Methods:**
- GET: 26 endpoints
- POST: 20 endpoints
- PATCH: 2 endpoints
- PUT: 2 endpoints
- DELETE: 0 endpoints (revoke via POST)

---

**End of Comprehensive API Mapping**
