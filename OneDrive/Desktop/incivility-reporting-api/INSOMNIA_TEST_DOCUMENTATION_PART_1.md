# Incivility Reporting API - Insomnia Test Documentation (Part 1/5)

## Test Environment Setup

**Base URL:** `http://localhost:5000/api`
**Test Municipality:** `0d2e06b5-e3a7-421c-b45b-af2501809247`

## Available Categories (from current database):
```json
{
  "pothole": "450a69ac-0d96-47b5-b22b-80e54196ca78",
  "damaged_park_bench": "3f5bff43-16c3-494e-909b-34134a680b29", 
  "damaged_playground_equipment": "bbf59f4e-7bdb-4813-9c89-417c5d91c53a",
  "illegal_construction": "e52a043b-e5ee-4b5d-98f4-1d23e3b240a3",
  "building_collapse_risk": "7ffb1207-6e7e-44f6-ab0c-23077053772b",
  "illegal_dumping": "eacbe70c-2be3-44e4-9428-33b183191ca6",
  "overflowing_trash_bin": "d474948d-d7c8-486c-869e-dd659b75d5c9",
  "stray_animals": "ef91c2bd-4570-4c61-a6c5-f3aba5bea4ff",
  "broken_streetlight": "7d20123b-a857-46b3-87bc-049d871d8f1f",
  "traffic_sign_missing": "cbd20b7f-52cf-4220-8cd2-6c4b3c2c6ff7"
}
```

---

## Phase 1: Citizen Registration & Authentication

### 1.1 Citizen Registration

**URL:** `POST /auth/register`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "citizen1@test.com",
  "password": "SecurePass123!",
  "first_name": "Ahmed",
  "last_name": "Ben Ali", 
  "phone_number": "+21698123456",
  "address": "123 Rue Habib Bourguiba, Tunis",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "message": "Registration successful. Please check your email to verify your account.",
  "citizen_id": "generated-uuid-here",
  "verification_required": true
}
```

**Data Tracking:** Citizen created, email verification pending

---

### 1.2 Email Verification

**URL:** `POST /auth/verify-email`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "citizen1@test.com",
  "verification_code": "123456"
}
```

**Expected Response (200):**
```json
{
  "message": "Email verified successfully",
  "citizen_id": "citizen-uuid",
  "email_verified": true
}
```

**Data Tracking:** Citizen.email_verified = true

---

### 1.3 Citizen Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "citizen1@test.com",
  "password": "SecurePass123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "citizen": {
    "id": "citizen-uuid",
    "email": "citizen1@test.com", 
    "first_name": "Ahmed",
    "last_name": "Ben Ali",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "email_verified": true
  }
}
```

**Save for Later:** `access_token` → Use as `Bearer token` for authenticated requests

---

## Phase 2: Report Submission

### 2.1 Submit Pothole Report

**URL:** `POST /reports`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen_access_token}
```

**Body:**
```json
{
  "category_id": "450a69ac-0d96-47b5-b22b-80e54196ca78",
  "title": "Large pothole on Avenue Habib Bourguiba", 
  "description": "Deep pothole causing damage to vehicles. Located near intersection with Rue de la République.",
  "location": "Avenue Habib Bourguiba, near République intersection",
  "latitude": 36.8065,
  "longitude": 10.1815,
  "severity": 4,
  "photo_url": "https://example.com/photos/pothole-001.jpg"
}
```

**Expected Response (201):**
```json
{
  "report": {
    "case_id": "generated-case-id-1",
    "category_id": "450a69ac-0d96-47b5-b22b-80e54196ca78",
    "title": "Large pothole on Avenue Habib Bourguiba",
    "status": "RECEIVED",
    "priority_score": 4,
    "citizen_id": "citizen-uuid",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "created_at": "2026-01-01T15:30:00Z"
  },
  "message": "Report submitted successfully"
}
```

**Data Tracking:** 
- Report created with status "RECEIVED"
- Department: urban_planning (from category)
- Priority calculated

---

### 2.2 Submit Illegal Dumping Report

**URL:** `POST /reports`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen_access_token}
```

**Body:**
```json
{
  "category_id": "eacbe70c-2be3-44e4-9428-33b183191ca6",
  "title": "Illegal waste dumping behind market",
  "description": "Large pile of construction waste dumped illegally. Contains concrete, tiles, and debris.",
  "location": "Behind Central Market, Rue Ibn Khaldoun",
  "latitude": 36.8025,
  "longitude": 10.1795,
  "severity": 5,
  "photo_url": "https://example.com/photos/dumping-002.jpg"
}
```

**Expected Response (201):**
```json
{
  "report": {
    "case_id": "generated-case-id-2", 
    "category_id": "eacbe70c-2be3-44e4-9428-33b183191ca6",
    "title": "Illegal waste dumping behind market",
    "status": "RECEIVED",
    "priority_score": 5,
    "citizen_id": "citizen-uuid",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "created_at": "2026-01-01T15:35:00Z"
  },
  "message": "Report submitted successfully"
}
```

**Data Tracking:**
- Report created with status "RECEIVED"
- Department: sanitation_health
- Higher priority (severity 5)

---

### 2.3 Register Second Citizen for Validation

**URL:** `POST /auth/register`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "citizen2@test.com",
  "password": "SecurePass123!",
  "first_name": "Fatima",
  "last_name": "Trabelsi",
  "phone_number": "+21698654321",
  "address": "456 Avenue de la Liberté, Tunis", 
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "message": "Registration successful. Please check your email to verify your account.",
  "citizen_id": "citizen2-uuid",
  "verification_required": true
}
```

---

### 2.4 Citizen 2 Email Verification & Login

**URL:** `POST /auth/verify-email`
**Body:**
```json
{
  "email": "citizen2@test.com",
  "verification_code": "654321"
}
```

**URL:** `POST /auth/login`
**Body:**
```json
{
  "email": "citizen2@test.com",
  "password": "SecurePass123!"
}
```

**Expected Response:** Similar to 1.3, save `citizen2_access_token`

---

### 2.5 Citizen 2 Validates Pothole Report

**URL:** `POST /reports/{case_id_1}/validate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen2_access_token}
```

**Body:**
```json
{
  "is_valid": true,
  "comment": "Confirmed - this pothole is very dangerous and needs immediate attention"
}
```

**Expected Response (200):**
```json
{
  "message": "Validation recorded successfully",
  "validation": {
    "citizen_id": "citizen2-uuid",
    "is_valid": true,
    "comment": "Confirmed - this pothole is very dangerous and needs immediate attention",
    "validated_at": "2026-01-01T15:40:00Z"
  },
  "updated_priority": 5
}
```

**Data Tracking:**
- Report validation added
- Priority score increased due to citizen confirmation
- Status remains "RECEIVED"

---

## Phase 3: Super Admin Setup

### 3.1 Super Admin Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "super.admin@municipality.tn",
  "password": "AdminSecure123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "super-admin-uuid",
    "email": "super.admin@municipality.tn",
    "role": "SUPER_ADMIN",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `super_admin_token`

---

### 3.2 Create Mayor

**URL:** `POST /officials`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {super_admin_token}
```

**Body:**
```json
{
  "email": "mayor@tunis.municipality.tn",
  "password": "MayorSecure123!",
  "first_name": "Mohamed",
  "last_name": "Kassem",
  "role": "MAYOR",
  "department_key": null,
  "phone_number": "+21671234567",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "official": {
    "id": "mayor-uuid",
    "email": "mayor@tunis.municipality.tn",
    "first_name": "Mohamed",
    "last_name": "Kassem", 
    "role": "MAYOR",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "created_at": "2026-01-01T15:45:00Z"
  },
  "message": "Official created successfully"
}
```

**Data Tracking:** Mayor created for municipality

---

### 3.3 Create Urban Planning Department Head

**URL:** `POST /officials`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {super_admin_token}
```

**Body:**
```json
{
  "email": "urban.head@tunis.municipality.tn",
  "password": "DeptHead123!",
  "first_name": "Karim",
  "last_name": "Nasr",
  "role": "DEPT_HEAD",
  "department_key": "urban_planning",
  "phone_number": "+21671234568",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "official": {
    "id": "urban-head-uuid",
    "email": "urban.head@tunis.municipality.tn",
    "first_name": "Karim",
    "last_name": "Nasr",
    "role": "DEPT_HEAD", 
    "department_key": "urban_planning",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "created_at": "2026-01-01T15:46:00Z"
  },
  "message": "Official created successfully"
}
```

---

### 3.4 Create Sanitation Department Head

**URL:** `POST /officials`
**Headers:** 
```
Content-Type: application/json  
Authorization: Bearer {super_admin_token}
```

**Body:**
```json
{
  "email": "sanitation.head@tunis.municipality.tn",
  "password": "DeptHead123!",
  "first_name": "Amina",
  "last_name": "Bouaziz",
  "role": "DEPT_HEAD",
  "department_key": "sanitation_health",
  "phone_number": "+21671234569",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):** Similar structure to 3.3

---

### 3.5 Create Urban Planning Field Worker

**URL:** `POST /officials`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {super_admin_token}
```

**Body:**
```json
{
  "email": "worker.urban@tunis.municipality.tn",
  "password": "Worker123!",
  "first_name": "Youssef",
  "last_name": "Mejri",
  "role": "FIELD_WORKER",
  "department_key": "urban_planning",
  "phone_number": "+21671234570",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "official": {
    "id": "urban-worker-uuid",
    "email": "worker.urban@tunis.municipality.tn",
    "first_name": "Youssef",
    "last_name": "Mejri",
    "role": "FIELD_WORKER",
    "department_key": "urban_planning", 
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "created_at": "2026-01-01T15:48:00Z"
  },
  "message": "Official created successfully"
}
```

---

### 3.6 Create Sanitation Field Worker

**URL:** `POST /officials`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {super_admin_token}
```

**Body:**
```json
{
  "email": "worker.sanitation@tunis.municipality.tn",
  "password": "Worker123!",
  "first_name": "Leila",
  "last_name": "Jaziri",
  "role": "FIELD_WORKER",
  "department_key": "sanitation_health",
  "phone_number": "+21671234571",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):** Similar structure to 3.5

---

## Part 1 Summary

**Created Test Data:**
- 2 Citizens (verified and logged in)
- 2 Reports (pothole + illegal dumping) 
- 1 Validation (pothole confirmed by citizen 2)
- 1 Mayor + 2 Department Heads + 2 Workers

**Current Report Status:**
- Case 1 (Pothole): RECEIVED, Priority 5, Department: urban_planning
- Case 2 (Illegal Dumping): RECEIVED, Priority 5, Department: sanitation_health

**Next Phase:** Mayor resource allocation and budget setup

**Tokens to Save:**
- `citizen_access_token`
- `citizen2_access_token` 
- `super_admin_token`
- Will need: mayor, dept heads, and workers tokens

---

*This completes Part 1. Ready for Part 2: Mayor Resource Management & Budget Setup*