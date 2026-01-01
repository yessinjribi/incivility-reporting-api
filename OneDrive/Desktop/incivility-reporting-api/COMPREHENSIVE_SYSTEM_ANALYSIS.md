# 🔍 Comprehensive System Analysis & Anomaly Detection

**Date:** January 1, 2026  
**Purpose:** Complete code analysis, data flow mapping, and anomaly detection before pytest implementation

---

## 📊 DATA MODEL ANALYSIS

### Core Entities & Relationships

```
┌─────────────────┐
│  Municipality   │
│  (id, name)     │
└────────┬────────┘
         │ 1
         │
         │ *
    ┌────┴─────────────────────────┬──────────────────┬─────────────────┐
    │                              │                  │                 │
┌───▼──────────┐      ┌────────────▼─────┐  ┌───────▼────────┐  ┌─────▼──────────┐
│   Citizen    │      │ MunicipalityOff. │  │ DepartmentBudget│  │  ResourceInv   │
│ (home_muni)  │      │ (work_muni, role)│  │ (fiscal_year)   │  │ (quantities)   │
└──────┬───────┘      └────────┬──────────┘  └─────────────────┘  └────────────────┘
       │                       │
       │ *                     │ *
       │                       │
       │            ┌──────────▼──────────┐
       └────────────►      Report         │
                    │  (case_id PK)       │
                    │  - municipality_id  │
                    │  - category_id      │
                    │  - reporter_*_id    │
                    │  - assigned_to_id   │
                    │  - resolved_by_id   │
                    └──────┬──────────────┘
                           │
                           │ 1
                           │
                           │ *
                    ┌──────▼──────────────┐
                    │ IncidentResourceUsage│
                    │  - report_id (FK)    │
                    │  - resource_id (FK)  │
                    │  - quantity_used     │
                    └──────────────────────┘
```

### Database Tables (12 core tables)

1. **municipalities** - Town/city entities
2. **citizens** - Public users who report incidents
3. **municipality_officials** - Staff (SUPER_ADMIN, MAYOR, DEPT_HEAD, FIELD_WORKER)
4. **reports** - Incident cases with `case_id` as PK
5. **categories** - Incident types (pothole, illegal_dumping, etc.)
6. **resources** - Master catalog of 16 resources (trucks, equipment, consumables)
7. **municipality_resource_inventories** - Per-municipality resource quantities
8. **incident_category_resource_requirements** - Default resources per incident type
9. **incident_resource_usages** - Tracks resources allocated/used per case
10. **department_budgets** - Budget allocation & tracking per department
11. **resource_requests** - Requests from dept heads (RESOURCE, MAINTENANCE, BUDGET)
12. **resource_allocations** - (Legacy? May need removal)

---

## 🔐 AUTHENTICATION & AUTHORIZATION

### User Types & Access Matrix

| Endpoint Category | PUBLIC | CITIZEN | SUPER_ADMIN | MAYOR | DEPT_HEAD | FIELD_WORKER |
|-------------------|--------|---------|-------------|-------|-----------|--------------|
| **Auth** (register, login, verify) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Reports** (submit, view) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Officials Management** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Mayor Dashboard & Analytics** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Mayor Resource Allocation** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Mayor Request Approval** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Dept Head Analytics** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Dept Head Resource Requests** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Field Worker Tasks** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

### JWT Token Configuration
- **Access Token Lifetime:** 1440 minutes (24 hours) - FOR TESTING ONLY
- **Refresh Token:** Available for citizens and officials
- **Identity:** Stored as user ID (citizen.id or official.id)

---

## 🔄 COMPLETE WORKFLOW ANALYSIS

### Workflow 1: Report Submission → Resolution

```
1. CITIZEN SUBMITS REPORT
   POST /api/v1/reports
   Input: {title, description, category_id, latitude, longitude, photos[], municipality_id}
   Output: {case_id, status: "received", priority_score}
   
   ↓ [Report created with case_id = "INC-2026-001"]

2. MAYOR VIEWS DASHBOARD
   GET /api/v1/mayors/dashboard
   Output: {kpis, reports_by_status, budget_summary, resource_alerts}
   
   ↓ [Mayor sees report in dashboard]

3. MAYOR ALLOCATES RESOURCES TO CASE
   POST /api/v1/mayors/resources/allocate
   Input: {
     case_id: "INC-2026-001",
     use_defaults: true  // Uses category resource requirements
   }
   Process:
   - Fetches incident_category_resource_requirements for category
   - Creates IncidentResourceUsage records
   - Reduces municipality_resource_inventories.quantity_available
   - Increases quantity_allocated
   
   ↓ [Resources allocated from municipality inventory]

4. DEPT HEAD ASSIGNS WORKER
   (Currently not implemented - ANOMALY #1)
   Expected: PUT /api/v1/dept-heads/incidents/{case_id}/assign
   Should set: report.assigned_to_official_id = worker_id
   
   ↓ [Worker receives assignment]

5. FIELD WORKER VIEWS TASK
   GET /api/v1/workers/tasks/{case_id}
   Output: {case_id, title, description, resources_allocated[]}
   
   ↓ [Worker begins work]

6. FIELD WORKER UPDATES STATUS
   PATCH /api/v1/workers/tasks/{case_id}/status
   Input: {status: "in_progress"}
   Updates: report.status = IN_PROGRESS
   
   ↓ [Work in progress]

7. FIELD WORKER COMPLETES & RECORDS ACTUAL USAGE
   POST /api/v1/workers/tasks/{case_id}/resolution
   Input: {
     photos: [],
     resources_used: [
       {resource_id, quantity_used, notes}
     ]
   }
   Process:
   - Updates IncidentResourceUsage.quantity_used (actual vs allocated)
   - Reduces municipality_resource_inventories.quantity_on_hand
   - Reduces quantity_allocated
   - Sets report.status = RESOLVED
   - Sets report.resolved_by_official_id
   - Sets report.resolved_at
   
   ↓ [Case closed, inventory updated]

8. DEPT HEAD REVIEWS ANALYTICS
   GET /api/v1/dept-heads/analytics/resource-usage
   Output: {total_cost, resource_breakdown, most_used_resource}
   
9. MAYOR TRACKS DEPARTMENT PERFORMANCE
   GET /api/v1/mayors/analytics/details
   Output: {reports_analytics, budget_analytics, resource_analytics, map_data}

10. CITIZEN RECEIVES NOTIFICATION (Future: not implemented)
```

### Workflow 2: Resource Request Flow

```
1. DEPT HEAD REQUESTS RESOURCES
   POST /api/v1/dept-heads/resource-requests
   Input: {
     request_type: "resource" | "maintenance" | "budget",
     resource_id: "uuid",
     requested_quantity: 10,
     justification: "..."
   }
   Creates: ResourceRequest with status=PENDING
   
   ↓

2. MAYOR VIEWS REQUESTS
   GET /api/v1/mayors/requests
   Output: [
     {id, department_key, request_type, status, resource, quantity}
   ]
   
   ↓

3A. MAYOR APPROVES
   POST /api/v1/mayors/requests/{request_id}/approve
   Process:
   - Sets status=APPROVED
   - If BUDGET request: Increases DepartmentBudget.allocated_budget
   - If RESOURCE request: Increases MunicipalityResourceInventory.quantity_on_hand
   
3B. MAYOR DENIES
   POST /api/v1/mayors/requests/{request_id}/deny
   Input: {denial_reason}
   Process:
   - Sets status=DENIED
   - Records approval_notes
```

### Workflow 3: Budget Management

```
1. MAYOR SETS INITIAL DEPARTMENT BUDGET
   PUT /api/v1/mayors/budget/departments/{dept_key}
   Input: {
     allocated_budget: 100000,
     q1_allocated: 25000,
     q2_allocated: 25000,
     q3_allocated: 25000,
     q4_allocated: 25000
   }
   Creates/Updates: DepartmentBudget for fiscal_year=2026
   
2. RESOURCE USAGE DEDUCTS FROM BUDGET
   (When resources are used, cost is calculated)
   cost = quantity_used * resource.unit_cost
   DepartmentBudget.spent_budget += cost
   
3. MAYOR MONITORS BUDGET ALERTS
   GET /api/v1/mayors/budget/departments/{dept_key}/alerts
   Alerts:
   - budget_usage > 75%: "warning"
   - budget_usage > 90%: "critical"
   - estimated days until depletion < 30: "projection alert"
```

---

## 🚨 DETECTED ANOMALIES & ISSUES

### ❌ CRITICAL ISSUES

#### 1. **Missing Assignment Endpoint**
**Problem:** No endpoint for department heads to assign workers to cases  
**Impact:** Workers can't be properly assigned to reports  
**Expected:** `PUT /api/v1/dept-heads/incidents/{case_id}/assign`  
**Current:** Assignment logic missing  
**Fix Required:** Create endpoint in department_heads.py

#### 2. **Inconsistent Field Names: case_id vs report_id**
**Problem:** IncidentResourceUsage has `report_id` field but endpoints use `case_id`  
**Impact:** Confusion and potential FK mismatch  
**Locations:**
- models/incident_resource_usage.py: `report_id` column
- resources/mayors.py POST /allocate: uses `case_id` in request
- resources/workers.py: uses `case_id` in URL params
**Fix:** Standardize on `case_id` everywhere (it's the PK of reports table)

#### 3. **Resource Allocation Logic Gap**
**Problem:** Mayor allocates resources but there's no validation that department actually needs them  
**Impact:** Over-allocation or misallocation of resources  
**Expected Flow:**
```
category → has default requirements → mayor allocates based on defaults
                                    ↓
                         worker records actual usage
```
**Current:** ✅ Implemented correctly (uses incident_category_resource_requirements)

#### 4. **Budget Deduction Missing**
**Problem:** Resource usage creates cost calculation but doesn't deduct from DepartmentBudget.spent_budget  
**Impact:** Budget tracking inaccurate  
**File:** resources/workers.py line ~200  
**Fix Required:** Add budget deduction logic in worker resolution endpoint

#### 5. **Inventory Update Logic Error**
**Problem:** Worker resolution decreases quantity_allocated but also decreases quantity_on_hand  
**Impact:** Double-counting resource consumption  
**Current Logic:**
```python
inventory.quantity_allocated -= quantity  # ✅ Correct
inventory.quantity_on_hand -= quantity     # ❌ Wrong - should happen at allocation, not resolution
```
**Fix:** Only update `quantity_allocated` at resolution. The `quantity_on_hand` should remain unchanged (it was already allocated).

### ⚠️ MEDIUM PRIORITY ISSUES

#### 6. **resource_allocations Table Unused**
**Problem:** Table exists but no code references it  
**Impact:** Database bloat, confusion  
**Fix:** Either implement usage or drop table via migration

#### 7. **Priority Score Calculation Incomplete**
**Problem:** Priority score formula mentions factors but implementation unclear  
**Factors:**
- severity (1-5)
- manual_priority_boost (mayor can boost)
- citizen_confirmations count
- time elapsed since report
**Current:** Basic calculation exists but may need refinement  
**Location:** Not implemented in models/report.py  
**Fix:** Add `calculate_priority_score()` method

#### 8. **Status Transition Validation Missing**
**Problem:** No validation that status changes follow valid transitions  
**Example:** Can a report go from RECEIVED directly to RESOLVED? Should require ASSIGNED → IN_PROGRESS → RESOLVED  
**Impact:** Invalid workflow states  
**Fix:** Add status transition validator in Report model

#### 9. **No Cascade Delete Protection**
**Problem:** If municipality is deleted, orphaned records remain  
**Tables Affected:** reports, citizens, officials, budgets, inventories  
**Fix:** Add ON DELETE CASCADE or ON DELETE RESTRICT to FK constraints

#### 10. **Email Verification Token Not Expiring**
**Problem:** verification_sent_at stored but no expiration check  
**Security Risk:** Old tokens remain valid indefinitely  
**Fix:** Add expiration validation (e.g., 24-hour limit)

### ℹ️ LOW PRIORITY / SUGGESTIONS

#### 11. **Duplicate IncidentResourceUsage Import**
**File:** department_heads.py line 16-17  
**Issue:** `IncidentResourceUsage` imported twice  
**Fix:** Remove duplicate

#### 12. **MunicipalResource Import Still Present**
**Files:** department_heads.py, workers.py (before recent fix)  
**Issue:** References to deleted table  
**Status:** ✅ FIXED in recent updates

#### 13. **Missing Pagination**
**Endpoints Affected:**
- GET /api/v1/reports (can return thousands of records)
- GET /api/v1/mayors/reports
- GET /api/v1/dept-heads/incidents
**Fix:** Add `page` and `limit` query params

#### 14. **No Rate Limiting**
**Impact:** API vulnerable to abuse  
**Fix:** Implement Flask-Limiter

#### 15. **Missing Input Sanitization**
**Risk:** XSS attacks via report titles/descriptions  
**Fix:** Add HTML sanitization for user inputs

---

## 🔧 DATA MODEL CORRECTIONS NEEDED

### Correction 1: IncidentResourceUsage Table

**Current Schema:**
```python
report_id = db.Column(db.String(50), db.ForeignKey('reports.case_id'))
quantity_used = db.Column(db.Integer)
unit = db.Column(db.String(50))
cost = db.Column(db.Float)
```

**Issues:**
- `unit` field redundant (already in resources table)
- `cost` calculated but not used for budget deduction

**Proposed Fix:**
```python
report_id → case_id  # Rename for consistency
Remove 'unit' field (use resource.unit instead)
Keep 'cost' but ensure it updates DepartmentBudget
```

### Correction 2: ResourceRequest Table

**Current:** Has both `resource_id` and `resource_id_maintenance`  
**Issue:** Confusing naming, should use single field  
**Fix:** Use single `resource_id` field with `request_type` enum differentiating purpose

### Correction 3: Report Priority Score

**Missing:** Automatic priority calculation  
**Needed:**
```python
def calculate_priority_score(self):
    base = self.severity * 1.5
    time_factor = (datetime.utcnow() - self.created_at).days * 0.1
    confirmations_factor = len(self.citizen_confirmations) * 0.5
    return min(10.0, base + time_factor + confirmations_factor + self.manual_priority_boost)
```

---

## 📝 ENDPOINT INPUT/OUTPUT SPECIFICATIONS

### Complete Endpoint Catalog (52 endpoints)

#### AUTH ENDPOINTS (4)
```
1. POST /api/v1/auth/register
   Input: {email, password, full_name, home_municipality_id}
   Output: {message: "Verification email sent"}
   Auth: PUBLIC

2. POST /api/v1/auth/login
   Input: {email, password}
   Output: {access_token, refresh_token}
   Auth: PUBLIC

3. GET /api/v1/auth/verify-email?token={token}
   Input: Query param 'token'
   Output: {message, redirect_url}
   Auth: PUBLIC

4. POST /api/v1/auth/refresh
   Input: JWT refresh token
   Output: {access_token, refresh_token}
   Auth: CITIZEN + JWT
```

#### OFFICIALS MANAGEMENT (5) - SUPER_ADMIN only
```
5. POST /api/v1/officials/invite
   Input: {email, full_name, work_municipality_id, department_key, role}
   Output: {message, invite_token}
   Auth: SUPER_ADMIN

6. POST /api/v1/officials/accept-invite
   Input: {token, password}
   Output: {access_token, refresh_token}
   Auth: PUBLIC (with token)

7. POST /api/v1/officials/login
   Input: {email, password}
   Output: {access_token, refresh_token}
   Auth: PUBLIC

8. GET /api/v1/officials
   Output: [{id, email, full_name, role, department_key}]
   Auth: SUPER_ADMIN

9. POST /api/v1/officials/{official_id}/verify-email
   Input: official_id path param
   Output: {message}
   Auth: SUPER_ADMIN
```

#### REPORTS/INCIDENTS (10)
```
10. POST /api/v1/reports
    Input: {title, description, category_id, municipality_id, latitude, longitude, photos[]}
    Output: {case_id, status, priority_score, created_at}
    Auth: CITIZEN or OPTIONAL

11. GET /api/v1/reports
    Query: ?municipality_id, ?category_id, ?status, ?severity
    Output: {reports: [], total_count}
    Auth: PUBLIC or OPTIONAL

12. GET /api/v1/reports/me
    Output: {reports: []}
    Auth: CITIZEN

13. GET /api/v1/reports/{case_id}
    Output: {case_id, title, description, status, photos[], resources_used[], status_history[]}
    Auth: PUBLIC or OPTIONAL

14. POST /api/v1/reports/{case_id}/photos
    Input: {photos: [{url, type, storage_provider}]}
    Output: {message, photos_count}
    Auth: CITIZEN (owner)

15. POST /api/v1/reports/{case_id}/validate
    Input: {comment, proof_photos[]}
    Output: {message, new_priority}
    Auth: CITIZEN

16. POST /api/v1/reports/{case_id}/submit-resolution
    Input: {comment, photos[]}
    Output: {message, priority_adjusted}
    Auth: CITIZEN

17. GET /api/v1/reports/{case_id}/nearby
    Query: ?radius (default 500m)
    Output: {nearby_reports: []}
    Auth: PUBLIC or OPTIONAL

18. GET /api/v1/reports/categories
    Output: {categories: [{key, name_en, name_fr, name_ar, severity_default}]}
    Auth: PUBLIC

19. GET /api/v1/reports/municipalities
    Output: {municipalities: [{id, name, name_ar, name_en}]}
    Auth: PUBLIC
```

#### MAYOR ENDPOINTS (16) - MAYOR only
```
20. GET /api/v1/mayors/dashboard
    Output: {
      kpis: {total_reports, reports_received_today, high_priority_count, ...},
      period_comparison: {current, previous, change_percentage},
      reports_by_status: {},
      reports_by_category: {},
      budget_summary: {},
      resource_alerts: []
    }

21. GET /api/v1/mayors/analytics/details
    Query: ?period=week|month|quarter|year
    Output: {
      reports_analytics: {distribution_by_priority, avg_resolution_time, ...},
      budget_analytics: {},
      resource_analytics: {by_type, top_utilized},
      map_data: {incidents[], hotspots[]},
      suggestions: []  // AI-powered recurring issue detection
    }

22. GET /api/v1/mayors/reports
    Query: ?status, ?category, ?priority_min, ?priority_max, ?from_date, ?to_date
    Output: {reports: [], total, summary_stats}

23. GET /api/v1/mayors/reports/{case_id}
    Output: {full report details including assignment history}

24. POST /api/v1/mayors/reports/{case_id}/boost-priority
    Input: {reason: "optional"}
    Output: {message, old_priority, new_priority, boost_amount: 3.0}

25. GET /api/v1/mayors/budget
    Output: {departments: [{department_key, allocated, spent, remaining, alerts}]}

26. GET /api/v1/mayors/budget/analytics
    Output: {total_allocated, total_spent, departments_breakdown, trends}

27. PUT /api/v1/mayors/budget/departments/{dept_key}
    Input: {allocated_budget, q1_allocated, q2_allocated, q3_allocated, q4_allocated}
    Output: {message, budget_details}

28. GET /api/v1/mayors/budget/departments/{dept_key}/alerts
    Output: {alerts: [], budget_summary, projected_depletion_date}

29. GET /api/v1/mayors/resources
    Query: ?type, ?low_stock
    Output: {
      resources: [
        {id, resource_id, name, type, quantity_on_hand, quantity_allocated, 
         quantity_available, utilization_rate, alert}
      ],
      summary: {total_resources: 16, total_on_hand, total_allocated, total_available}
    }

30. GET /api/v1/mayors/resources/{resource_id}
    Output: {resource: {}, inventory: {}, usage_history: [], alerts: []}

31. PUT /api/v1/mayors/resources/{resource_id}
    Input: {quantity_on_hand, notes}
    Output: {message, quantity_on_hand, quantity_available}

32. POST /api/v1/mayors/resources/allocate
    Input: {
      case_id: "INC-2026-001",
      use_defaults: true,  // Uses category requirements
      resources: [{resource_id, quantity}]  // Optional manual override
    }
    Output: {message, case_id, allocated: [], errors: []}

33. GET /api/v1/mayors/requests
    Query: ?status, ?type, ?department
    Output: {requests: [{id, department, type, status, resource, quantity, created_at}]}

34. POST /api/v1/mayors/requests/{request_id}/approve
    Input: {approval_notes: "optional"}
    Output: {message, request_details}
    Process: Executes request (increases budget or resources)

35. POST /api/v1/mayors/requests/{request_id}/deny
    Input: {denial_reason}
    Output: {message}
```

#### DEPARTMENT HEAD ENDPOINTS (10) - DEPT_HEAD only
```
36. GET /api/v1/dept-heads/incidents
    Output: {count, incidents: []}

37. GET /api/v1/dept-heads/incidents/{case_id}
    Output: {case_id, details, resources_used, total_cost}

38. POST /api/v1/dept-heads/incidents/{case_id}/assign
    ⚠️ MISSING - ANOMALY #1
    Expected Input: {worker_id}
    Expected Output: {message, assigned_to}

39. POST /api/v1/dept-heads/incidents/{case_id}/priority-boost
    Input: {boost_amount, reason}
    Output: {message, previous_priority, new_priority}

40. POST /api/v1/dept-heads/incidents/{case_id}/notes
    Input: {notes}
    Output: {message, case_id}

41. GET /api/v1/dept-heads/analytics/department
    Output: {total_incidents, status_breakdown, avg_resolution_hours, high_priority_count}

42. GET /api/v1/dept-heads/analytics/resource-usage
    Output: {total_cost, resource_breakdown, most_used}

43. GET /api/v1/dept-heads/analytics/budget
    Output: {fiscal_year, allocated, spent, remaining, usage_percentage, quarterly_breakdown}

44. GET /api/v1/dept-heads/resource-requests
    Output: {count, requests: []}

45. POST /api/v1/dept-heads/resource-requests
    Input: {
      request_type: "resource" | "maintenance" | "budget",
      // For RESOURCE requests:
      resource_id, requested_quantity,
      // For MAINTENANCE requests:
      resource_id, maintenance_description, estimated_cost,
      // For BUDGET requests:
      requested_budget_amount, budget_justification
    }
    Output: {message, request_id, status: "pending"}
```

#### FIELD WORKER ENDPOINTS (4) - FIELD_WORKER only
```
46. GET /api/v1/workers/tasks
    Output: {count, tasks: []}

47. GET /api/v1/workers/tasks/{case_id}
    Output: {case_id, title, description, status, resources_used[], assigned_at}

48. PATCH /api/v1/workers/tasks/{case_id}/status
    Input: {status: "in_progress" | "resolved"}
    Output: {message, case_id, status, updated_at}

49. POST /api/v1/workers/tasks/{case_id}/resolution
    Input: {
      description: "optional",
      photos: [{url, type, storage_provider}],
      resources_used: [{resource_id, quantity_used, notes}]
    }
    Output: {message, case_id, status: "resolved", resolved_at}
    Process:
    - Adds photos
    - Records actual resource usage (updates IncidentResourceUsage)
    - Updates inventory (reduces allocated, reduces on_hand)
    - Marks as RESOLVED
```

---

## 💾 DATABASE OPERATIONS MATRIX

| Endpoint | SELECT | INSERT | UPDATE | DELETE | Tables Involved |
|----------|--------|--------|--------|--------|-----------------|
| POST /reports | ✅ | ✅ | ❌ | ❌ | reports, categories, municipalities |
| POST /mayors/resources/allocate | ✅ | ✅ | ✅ | ❌ | reports, incident_resource_usages, municipality_resource_inventories |
| POST /workers/resolution | ✅ | ✅ | ✅ | ❌ | reports, incident_resource_usages, municipality_resource_inventories |
| PUT /mayors/budget/departments | ✅ | ✅ | ✅ | ❌ | department_budgets, municipality_officials |
| POST /mayors/requests/approve | ✅ | ❌ | ✅ | ❌ | resource_requests, department_budgets, municipality_resource_inventories |

---

## 🧪 TESTING PRIORITIES

### Critical Path Tests (Must implement first)
1. ✅ Report submission flow
2. ✅ Mayor resource allocation with category defaults
3. ✅ Worker resolution with actual usage recording
4. ✅ Budget creation and tracking
5. ✅ Request approval/denial

### Edge Cases to Test
1. ❌ Allocating more resources than available
2. ❌ Double-allocation to same case
3. ❌ Worker records usage without allocation
4. ❌ Budget overrun scenarios
5. ❌ Invalid status transitions
6. ❌ Expired verification tokens
7. ❌ Concurrent resource allocations

### Security Tests
1. ❌ JWT token expiration
2. ❌ Role-based access control bypass attempts
3. ❌ SQL injection in search params
4. ❌ XSS in report titles/descriptions

---

## 📋 RECOMMENDED FIXES BEFORE PYTEST

### Phase 1: Critical Fixes (Do First)
```python
# Fix 1: Add missing assignment endpoint
# File: resources/department_heads.py
@blp.route('/incidents/<case_id>/assign')
class DeptHeadAssignWorker(MethodView):
    @jwt_required()
    def put(self, case_id):
        # Implementation needed
        pass

# Fix 2: Rename report_id to case_id in IncidentResourceUsage
# File: models/incident_resource_usage.py
# Change: report_id → case_id (column name)

# Fix 3: Fix inventory update logic
# File: resources/workers.py line ~200
# Remove: inventory.quantity_on_hand -= quantity
# Keep only: inventory.quantity_allocated -= quantity

# Fix 4: Add budget deduction
# File: resources/workers.py in resolution endpoint
# Add after resource usage recording:
budget = DepartmentBudget.query.filter_by(
    municipality_id=report.municipality_id,
    department_head_id=official.department_head_id,
    fiscal_year=datetime.utcnow().year
).first()
if budget:
    budget.spent_budget += cost
```

### Phase 2: Medium Priority
- Remove resource_allocations table if unused
- Add status transition validation
- Implement pagination for list endpoints
- Add priority score auto-calculation

### Phase 3: Nice to Have
- Rate limiting
- Input sanitization
- Token expiration checks
- Cascade delete protection

---

## ✅ VALIDATION CHECKLIST

Before running pytest:
- [ ] Fix #1: Add worker assignment endpoint
- [ ] Fix #2: Standardize case_id vs report_id
- [ ] Fix #3: Correct inventory update logic
- [ ] Fix #4: Add budget deduction
- [ ] Fix #5: Remove duplicate imports
- [ ] Fix #6: Add status transition validator
- [ ] Verify all FK relationships are correct
- [ ] Ensure all enums match between models and endpoints
- [ ] Test database migrations run cleanly
- [ ] Seed data creates proper initial state (all quantities = 0)

---

## 🎯 CONCLUSION

The system has a solid foundation with:
- ✅ Well-structured data models
- ✅ Comprehensive endpoint coverage
- ✅ Role-based authorization
- ✅ Resource tracking with category defaults
- ✅ Budget management
- ✅ Complete report lifecycle

However, **5 critical issues must be fixed** before pytest implementation to ensure accurate testing of the intended workflow. The most impactful fixes are:
1. Worker assignment endpoint (breaks workflow)
2. Inventory update logic (causes data corruption)
3. Budget deduction (breaks budget tracking)

Once these are corrected, the system will be ready for comprehensive pytest coverage.
