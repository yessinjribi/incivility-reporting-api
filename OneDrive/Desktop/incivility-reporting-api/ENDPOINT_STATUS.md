# QUICK REFERENCE: ENDPOINT STATUS SUMMARY

## ✅ COMPLETED CITIZEN ENDPOINTS (10/15)

| # | Method | Endpoint | Purpose | Status |
|---|--------|----------|---------|--------|
| 1 | POST | /api/v1/auth/register | Register citizen | ✅ Done |
| 2 | POST | /api/v1/auth/login | Login citizen | ✅ Done |
| 3 | GET | /api/v1/auth/verify-email | Verify email | ✅ Done |
| 4 | POST | /api/v1/auth/refresh | Refresh token | ✅ Done |
| 5 | POST | /api/v1/reports | Submit report | ✅ Done |
| 6 | GET | /api/v1/reports | List reports | ✅ Done |
| 7 | GET | /api/v1/reports/<case_id> | Get report details | ✅ Done |
| 8 | GET | /api/v1/reports/me | My reports | ✅ Done |
| 9 | POST | /api/v1/reports/<case_id>/confirm | Validate report | ✅ Done |
| 10 | POST | /api/v1/reports/<case_id>/resolve | Submit resolution | ✅ Done |

---

## ❌ MISSING CITIZEN ENDPOINTS (5 endpoints - HIGH PRIORITY)

| # | Method | Endpoint | Purpose | Priority |
|---|--------|----------|---------|----------|
| 11 | GET | /api/v1/reports/heatmap | Heatmap data | 🔴 HIGH |
| 12 | GET | /api/v1/reports/statistics | Public statistics | 🔴 HIGH |
| 13 | GET | /api/v1/citizen/profile | Get profile | 🟡 MED |
| 14 | PATCH | /api/v1/citizen/profile | Update profile | 🟡 MED |
| 15 | GET | /api/v1/citizen/my-validations | My validations | 🟡 MED |

**RECOMMENDATION**: Complete endpoints 11 & 12 before moving to officials (both are public and heavily used)

---

## 🆕 OFFICIALS ENDPOINTS (18 endpoints - NOT STARTED)

### Tier 1: Authentication & Account (4 endpoints)
- POST /api/v1/officials/invite
- POST /api/v1/officials/accept-invite
- POST /api/v1/officials/login
- POST /api/v1/officials/refresh

### Tier 2: Mayor Dashboard (4 endpoints)
- GET /api/v1/mayor/all-reports
- GET /api/v1/mayor/dashboard
- GET /api/v1/mayor/heatmap-data
- GET /api/v1/mayor/trend-analysis

### Tier 3: Department Head (6 endpoints)
- GET /api/v1/dept-head/tasks
- POST /api/v1/dept-head/tasks/<case_id>/assign
- PATCH /api/v1/dept-head/tasks/<case_id>/validate
- PATCH /api/v1/dept-head/tasks/<case_id>/priority
- GET /api/v1/dept-head/my-team
- GET /api/v1/dept-head/task-metrics

### Tier 4: Field Worker (5 endpoints)
- GET /api/v1/field-worker/my-assignments
- PATCH /api/v1/field-worker/tasks/<case_id>/start
- PATCH /api/v1/field-worker/tasks/<case_id>/complete
- GET /api/v1/field-worker/task/<case_id>/details

---

## DATABASE TABLES STATUS

### Existing Tables ✅
- [x] Municipality
- [x] Citizen
- [x] MunicipalityOfficial
- [x] Category
- [x] Report
- [x] (StatusHistory - stored as JSON in Report)
- [x] (Confirmations - stored as JSON in Report)
- [x] (Resolutions - stored as JSON in Report)

### Tables Needing Updates (if any)
- [ ] MunicipalityOfficial (may add: last_login, is_active, phone_number)
- [ ] Report (may add: completion_photos field if not in JSON)

---

## RESOURCE FILES STATUS

| File | Status | Purpose |
|------|--------|---------|
| resources/auth.py | ✅ Exists | Citizen authentication |
| resources/reports.py | ✅ Exists | Citizen report management |
| resources/officials.py | ❌ Missing | Official account management |
| resources/mayor.py | ❌ Missing | Mayor dashboard |
| resources/dept_head.py | ❌ Missing | Dept head task management |
| resources/field_worker.py | ❌ Missing | Field worker operations |

---

## SUGGESTED NEXT STEPS

### Before Starting Officials Endpoints:
1. ✅ Finish 2 critical citizen endpoints (#11, #12)
2. ✅ Test all citizen flows end-to-end
3. ✅ Review database schema completeness

### When Starting Officials:
1. Create resources/officials.py
2. Add Super-Admin role to enums (if needed)
3. Create migrations for schema updates
4. Implement invite system
5. Create login/authentication for officials

---
