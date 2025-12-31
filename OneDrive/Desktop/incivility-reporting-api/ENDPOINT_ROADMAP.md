# Incivility Reporting API - Endpoint Development Roadmap

## PART 1: CITIZEN ENDPOINTS ANALYSIS

### ✅ EXISTING CITIZEN ENDPOINTS (COMPLETED)

#### Authentication Endpoints (auth.py)
1. **POST /api/v1/auth/register** - Register new citizen
2. **POST /api/v1/auth/login** - Login citizen
3. **GET /api/v1/auth/verify-email** - Verify email with 6-digit code
4. **POST /api/v1/auth/refresh** - Refresh JWT token

#### Report Endpoints (reports.py)
5. **POST /api/v1/reports** - Submit new report (anonymous or authenticated)
6. **GET /api/v1/reports** - List all reports (public, filterable)
7. **GET /api/v1/reports/<case_id>** - Get report details with confirmations & resolutions
8. **GET /api/v1/reports/me** - Get my submitted reports (authenticated)
9. **POST /api/v1/reports/<case_id>/confirm** - Add crowd-verification (citizen validation)
10. **POST /api/v1/reports/<case_id>/resolve** - Submit resolution evidence (citizen comment)

---

### ❌ MISSING CITIZEN ENDPOINTS (TO BE COMPLETED)

#### Report Management
11. **GET /api/v1/reports/heatmap** - Get heatmap data (geolocated clusters by category)
    - Should return: lat/lon clusters with count, intensity
    - Optional filters: municipality, category, date_range
    - Public access (no auth required)

12. **GET /api/v1/reports/statistics** - Get public statistics
    - Should return: total_reports, resolved_count, avg_resolution_time, top_categories
    - By municipality filter
    - Public access (no auth required)

#### Citizen Dashboard/Profile
13. **GET /api/v1/citizen/profile** - Get authenticated citizen profile (OPTIONAL - may be added later)
    - Return: email, full_name, home_municipality, verification_status

14. **PATCH /api/v1/citizen/profile** - Update citizen profile (OPTIONAL)
    - Allow updating: full_name, password, home_municipality

15. **GET /api/v1/citizen/my-validations** - Get all reports I've validated (OPTIONAL)
    - Return: list of reports where user is a validator

---

## PART 2: MUNICIPALITY OFFICIALS ENDPOINTS (TO BE CREATED)

### PRIORITY ORDER FOR IMPLEMENTATION

---

### TIER 1: AUTHENTICATION & ACCOUNT MANAGEMENT

#### Super-Admin Account Management (NEW RESOURCE FILE: resources/officials.py)
1. **POST /api/v1/officials/invite** - Super-Admin invites new official
   - Requires: Super-Admin role (to be implemented)
   - Body: email, role (mayor/dept_head/field_worker), department (if not mayor), work_municipality
   - Returns: invitation link (48hr validity)
   - **NEW TABLE NEEDED**: OfficialInvitation (if separate from MunicipalityOfficial)
   
2. **POST /api/v1/officials/accept-invite** - Official accepts invitation & sets password
   - Requires: Valid invitation token
   - Body: invite_token, password
   - Returns: access_token, refresh_token

3. **POST /api/v1/officials/login** - Official login
   - Body: email, password
   - Returns: access_token, refresh_token, role, department

4. **POST /api/v1/officials/refresh** - Refresh official token
   - Requires: Valid refresh_token
   - Returns: new access_token

---

### TIER 2: MAYOR DASHBOARD & MUNICIPALITY-WIDE VIEW

#### Mayor Reports (NEW RESOURCE FILE: resources/mayor.py)
5. **GET /api/v1/mayor/all-reports** - Get all reports in municipality
   - Requires: Mayor role
   - Query params: status, category, date_from, date_to, sort, page, per_page
   - Returns: list of reports with priority_score, status, resolution_time

6. **GET /api/v1/mayor/dashboard** - Municipality KPI dashboard
   - Requires: Mayor role
   - Returns: {
       - total_reports_filed
       - resolved_count
       - avg_resolution_time_hours
       - pending_count
       - top_categories: [{category, count, avg_time}]
       - bottleneck_analysis: [{status, avg_hours_in_status}]
       - recent_reports: [last 10 reports]
     }

7. **GET /api/v1/mayor/heatmap-data** - Heatmap specific to municipality
   - Requires: Mayor role
   - Returns: geospatial data for all open reports

8. **GET /api/v1/mayor/trend-analysis** - Trend analysis by location & time
   - Requires: Mayor role
   - Query: time_range (week/month/quarter), group_by (location/category)
   - Returns: trend data with patterns and recommendations

---

### TIER 3: DEPARTMENT HEAD TASK MANAGEMENT

#### Department Head Reports (NEW RESOURCE FILE: resources/dept_head.py)
9. **GET /api/v1/dept-head/tasks** - Get all tasks for my department
   - Requires: Dept-Head role
   - Query params: status, priority_sort, page, per_page
   - Returns: list of reports assigned to department

10. **POST /api/v1/dept-head/tasks/<case_id>/assign** - Assign task to field worker
    - Requires: Dept-Head role
    - Body: field_worker_id, notes (optional)
    - Returns: updated report with status=ASSIGNED

11. **PATCH /api/v1/dept-head/tasks/<case_id>/validate** - Validate received report
    - Requires: Dept-Head role
    - Body: notes (optional), severity_override (optional)
    - Returns: updated report with status=VALIDATED

12. **PATCH /api/v1/dept-head/tasks/<case_id>/priority** - Adjust priority manually
    - Requires: Dept-Head role
    - Body: manual_priority_boost (float)
    - Returns: updated report with new priority_score

13. **GET /api/v1/dept-head/my-team** - Get assigned field workers
    - Requires: Dept-Head role
    - Returns: list of field workers in my department

14. **GET /api/v1/dept-head/task-metrics** - Department task metrics
    - Requires: Dept-Head role
    - Returns: {avg_resolution_time, pending_count, completed_this_week, ...}

---

### TIER 4: FIELD WORKER MOBILE OPERATIONS

#### Field Worker Tasks (NEW RESOURCE FILE: resources/field_worker.py)
15. **GET /api/v1/field-worker/my-assignments** - Get my assigned tasks
    - Requires: Field-Worker role
    - Query: status (assigned/in_progress)
    - Returns: list of assigned reports with location details

16. **PATCH /api/v1/field-worker/tasks/<case_id>/start** - Mark task as in-progress
    - Requires: Field-Worker role
    - Body: start_location (lat/lon), notes (optional)
    - Returns: updated report with status=IN_PROGRESS

17. **PATCH /api/v1/field-worker/tasks/<case_id>/complete** - Mark task as resolved
    - Requires: Field-Worker role
    - Body: completion_photos (base64 array, max 5), notes (required), completion_location (optional)
    - Returns: updated report with status=RESOLVED, resolution_time_hours

18. **GET /api/v1/field-worker/task/<case_id>/details** - Get full task details for a report
    - Requires: Field-Worker role
    - Returns: report with all photos, history, crowd_validations

---

## PART 3: MISSING TABLES ANALYSIS

### Tables That Need to be Created:
None - all necessary tables already exist or can be stored in JSON columns of Report table.

### Tables That May Need Updates:
1. **MunicipalityOfficial** - Already exists, may need:
   - last_login timestamp
   - is_active boolean flag
   - phone_number field (optional)

2. **Report** - Already exists, may need:
   - completion_photos column (currently in JSON or as separate field)
   - resolution_notes column

---

## PART 4: IMPLEMENTATION SEQUENCE RECOMMENDATION

### Phase 1: Complete Citizen Endpoints (CURRENT)
- [ ] Implement missing citizen endpoints (11, 12, and optionally 13-15)
- [ ] Test all citizen flows end-to-end

### Phase 2: Official Infrastructure (NEXT)
- [ ] Create resources/officials.py
- [ ] Implement invite system & invitation acceptance
- [ ] Add Super-Admin role to enums if needed
- [ ] Create migration for any schema changes

### Phase 3: Mayor Dashboard (3RD)
- [ ] Create resources/mayor.py
- [ ] Implement dashboard KPI calculations
- [ ] Implement trend analysis queries

### Phase 4: Department Head Operations (4TH)
- [ ] Create resources/dept_head.py
- [ ] Implement task assignment logic
- [ ] Implement priority adjustment

### Phase 5: Field Worker Mobile (5TH)
- [ ] Create resources/field_worker.py
- [ ] Implement mobile-friendly task endpoints
- [ ] Implement completion photo upload

---

## KEY RELATIONSHIPS TO REMEMBER

### Official Role Hierarchy (from enums.py):
- **MAYOR**: Can view all reports, access municipality-wide analytics
- **DEPT_HEAD**: Can view only department reports, assign to field workers
- **FIELD_WORKER**: Can view only assigned tasks, update status, upload completion photos

### Department Categories (from enums.py):
- parks_green_spaces
- urban_planning
- sanitation_health
- shared_services

### Report Status Lifecycle:
RECEIVED → VALIDATED → ASSIGNED → IN_PROGRESS → RESOLVED → ARCHIVED

---

## DATABASE MIGRATIONS NEEDED

After implementing missing tables/fields:
1. Run: `docker-compose exec -T web flask db migrate -m "Add missing official fields"`
2. Run: `docker-compose exec -T web flask db upgrade`

---

## FILES TO CREATE/MODIFY

### Files to CREATE:
- [ ] backend/resources/officials.py (official management)
- [ ] backend/resources/mayor.py (mayor endpoints)
- [ ] backend/resources/dept_head.py (dept head endpoints)
- [ ] backend/resources/field_worker.py (field worker endpoints)

### Files to MODIFY:
- [ ] backend/app.py (register new blueprints)
- [ ] backend/models/municipality_official.py (add fields if needed)
- [ ] backend/models/report.py (add completion_photos if needed)
- [ ] backend/models/enums.py (add SUPER_ADMIN role if needed)
- [ ] classdiagram.mermaid (update with new relationships)

---
