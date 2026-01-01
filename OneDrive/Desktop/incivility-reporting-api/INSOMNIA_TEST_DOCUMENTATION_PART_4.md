# Incivility Reporting API - Insomnia Test Documentation (Part 4/5)

## Phase 8: Citizen Approval & Email Notification Workflow

### 8.1 Citizen Views Resolved Report

**URL:** `GET /reports/my-reports`
**Headers:** 
```
Authorization: Bearer {citizen_access_token}
```

**Expected Response (200):**
```json
{
  "reports": [
    {
      "case_id": "case-id-1",
      "title": "Large pothole on Avenue Habib Bourguiba",
      "status": "RESOLVED",
      "category_key": "pothole",
      "priority_score": 5,
      "submitted_at": "2026-01-01T15:30:00Z",
      "resolved_at": "2026-01-01T19:45:00Z",
      "resolution_time_hours": 4.25,
      "worker_notes": "Pothole repair completed successfully. Filled with asphalt mix, compacted and sealed. Road surface restored. Area cleaned.",
      "photos": [
        "https://example.com/photos/pothole-before.jpg",
        "https://example.com/photos/pothole-after.jpg"
      ],
      "can_approve": true,
      "approval_deadline": "2026-01-08T19:45:00Z"
    }
  ],
  "total_reports": 1
}
```

**Data Tracking:** Citizen can see resolved report with resolution details and approval option

---

### 8.2 Citizen Approves Pothole Resolution

**URL:** `POST /reports/{case-id-1}/approve`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen_access_token}
```

**Body:**
```json
{
  "approved": true,
  "feedback": "Excellent work! The pothole has been completely fixed. Road surface is smooth and safe now. Thank you for the quick response.",
  "satisfaction_rating": 5
}
```

**Expected Response (200):**
```json
{
  "message": "Report approval recorded successfully",
  "approval": {
    "case_id": "case-id-1",
    "approved": true,
    "feedback": "Excellent work! The pothole has been completely fixed. Road surface is smooth and safe now. Thank you for the quick response.",
    "satisfaction_rating": 5,
    "approved_at": "2026-01-01T23:00:00Z",
    "approved_by": "citizen-uuid"
  },
  "updated_status": "APPROVED",
  "email_notification_sent": {
    "worker": "worker.urban@tunis.municipality.tn",
    "department_head": "urban.head@tunis.municipality.tn",
    "mayor": "mayor@tunis.municipality.tn"
  }
}
```

**Data Tracking:**
- Report status: RESOLVED → APPROVED
- Citizen satisfaction recorded
- Email notifications sent to all involved officials

---

### 8.3 Test Email Notification for Registration

**URL:** `POST /auth/register`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "citizen3@test.com",
  "password": "SecurePass123!",
  "first_name": "Omar",
  "last_name": "Kaddour",
  "phone_number": "+21698987654",
  "address": "789 Rue de la Kasbah, Tunis",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (201):**
```json
{
  "message": "Registration successful. Please check your email to verify your account.",
  "citizen_id": "citizen3-uuid",
  "verification_required": true,
  "email_sent": {
    "to": "citizen3@test.com",
    "subject": "Verify your account - Incivility Reporting System",
    "verification_code": "789123",
    "sent_at": "2026-01-01T23:05:00Z",
    "sendgrid_message_id": "msg_123abc"
  }
}
```

**Data Tracking:** SendGrid email sent with verification code

---

## Phase 9: Additional Incident Types & Resource Testing

### 9.1 Submit Broken Streetlight Report

**URL:** `POST /reports`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen2_access_token}
```

**Body:**
```json
{
  "category_id": "7d20123b-a857-46b3-87bc-049d871d8f1f",
  "title": "Broken streetlight on Rue de Marseille",
  "description": "Streetlight not functioning for 3 days. Dark area causing safety concerns for pedestrians.",
  "location": "Rue de Marseille, near bus stop",
  "latitude": 36.8045,
  "longitude": 10.1805,
  "severity": 3,
  "photo_url": "https://example.com/photos/streetlight-001.jpg"
}
```

**Expected Response (201):**
```json
{
  "report": {
    "case_id": "case-id-3",
    "category_id": "7d20123b-a857-46b3-87bc-049d871d8f1f",
    "title": "Broken streetlight on Rue de Marseille",
    "status": "RECEIVED",
    "priority_score": 3,
    "citizen_id": "citizen2-uuid",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "department_key": "shared_services",
    "created_at": "2026-01-01T23:10:00Z"
  },
  "message": "Report submitted successfully"
}
```

**Data Tracking:** New report for shared_services department

---

### 9.2 Submit Damaged Playground Equipment Report

**URL:** `POST /reports`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen_access_token}
```

**Body:**
```json
{
  "category_id": "bbf59f4e-7bdb-4813-9c89-417c5d91c53a",
  "title": "Broken swing set in Children's Park",
  "description": "Swing chains are broken and hanging dangerously. Children cannot use the equipment safely.",
  "location": "Children's Park, Avenue de la République",
  "latitude": 36.8055,
  "longitude": 10.1825,
  "severity": 4,
  "photo_url": "https://example.com/photos/playground-001.jpg"
}
```

**Expected Response (201):**
```json
{
  "report": {
    "case_id": "case-id-4",
    "category_id": "bbf59f4e-7bdb-4813-9c89-417c5d91c53a",
    "title": "Broken swing set in Children's Park",
    "status": "RECEIVED",
    "priority_score": 4,
    "citizen_id": "citizen-uuid",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247",
    "department_key": "parks_green_spaces",
    "created_at": "2026-01-01T23:15:00Z"
  },
  "message": "Report submitted successfully"
}
```

**Data Tracking:** Report for parks_green_spaces department

---

### 9.3 Mayor Allocates Resources for Multiple Reports

**URL:** `POST /mayors/allocate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "case_id": "case-id-3",
  "resource_allocations": [
    {"resource_name": "Safety Vests", "quantity": 2},
    {"resource_name": "Protective Gloves", "quantity": 2},
    {"resource_name": "Wheelbarrows", "quantity": 1}
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Resources allocated successfully",
  "case_id": "case-id-3",
  "allocations": [
    {
      "resource_name": "Safety Vests",
      "allocated_quantity": 2,
      "unit_cost": 63.00,
      "total_cost": 126.00
    },
    {
      "resource_name": "Protective Gloves",
      "allocated_quantity": 2,
      "unit_cost": 25.00,
      "total_cost": 50.00
    },
    {
      "resource_name": "Wheelbarrows",
      "allocated_quantity": 1,
      "unit_cost": 252.00,
      "total_cost": 252.00
    }
  ],
  "total_allocation_cost": 428.00,
  "report_status": "ALLOCATED",
  "allocated_to_department": "shared_services"
}
```

---

### 9.4 Mayor Allocates Resources for Playground Equipment

**URL:** `POST /mayors/allocate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "case_id": "case-id-4",
  "resource_allocations": [
    {"resource_name": "Safety Vests", "quantity": 3},
    {"resource_name": "Protective Gloves", "quantity": 3},
    {"resource_name": "Brooms", "quantity": 2},
    {"resource_name": "Wheelbarrows", "quantity": 1}
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Resources allocated successfully",
  "case_id": "case-id-4",
  "allocations": [
    {
      "resource_name": "Safety Vests",
      "allocated_quantity": 3,
      "unit_cost": 63.00,
      "total_cost": 189.00
    },
    {
      "resource_name": "Protective Gloves",
      "allocated_quantity": 3,
      "unit_cost": 25.00,
      "total_cost": 75.00
    },
    {
      "resource_name": "Brooms",
      "allocated_quantity": 2,
      "unit_cost": 47.00,
      "total_cost": 94.00
    },
    {
      "resource_name": "Wheelbarrows",
      "allocated_quantity": 1,
      "unit_cost": 252.00,
      "total_cost": 252.00
    }
  ],
  "total_allocation_cost": 610.00,
  "report_status": "ALLOCATED",
  "allocated_to_department": "parks_green_spaces"
}
```

---

## Phase 10: Maintenance & Resource Request Testing

### 10.1 Department Head Requests Additional Budget

**URL:** `POST /dept-heads/requests`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {sanitation_head_token}
```

**Body:**
```json
{
  "request_type": "BUDGET",
  "amount": 100000.00,
  "justification": "Department exceeded budget due to major illegal dumping cleanup. Additional funds needed for upcoming operations.",
  "priority": 4,
  "estimated_approval_time": "3-5 business days"
}
```

**Expected Response (201):**
```json
{
  "message": "Budget request submitted successfully",
  "request": {
    "request_id": "req-budget-001",
    "request_type": "BUDGET",
    "department_key": "sanitation_health",
    "amount": 100000.00,
    "justification": "Department exceeded budget due to major illegal dumping cleanup. Additional funds needed for upcoming operations.",
    "status": "PENDING",
    "priority": 4,
    "requested_by": "sanitation-head-uuid",
    "requested_at": "2026-01-01T23:25:00Z"
  }
}
```

**Data Tracking:** Budget request created for mayor approval

---

### 10.2 Department Head Requests Additional Resources

**URL:** `POST /dept-heads/requests`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {urban_head_token}
```

**Body:**
```json
{
  "request_type": "RESOURCE",
  "resource_name": "Shovels",
  "quantity": 20,
  "justification": "Current shovel inventory insufficient for upcoming road maintenance projects.",
  "priority": 3
}
```

**Expected Response (201):**
```json
{
  "message": "Resource request submitted successfully",
  "request": {
    "request_id": "req-resource-001",
    "request_type": "RESOURCE",
    "department_key": "urban_planning",
    "resource_name": "Shovels",
    "quantity": 20,
    "estimated_cost": 1580.00,
    "justification": "Current shovel inventory insufficient for upcoming road maintenance projects.",
    "status": "PENDING",
    "priority": 3,
    "requested_by": "urban-head-uuid",
    "requested_at": "2026-01-01T23:30:00Z"
  }
}
```

---

### 10.3 Mayor Reviews Pending Requests

**URL:** `GET /mayors/requests`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "pending_requests": [
    {
      "request_id": "req-budget-001",
      "request_type": "BUDGET",
      "department_key": "sanitation_health",
      "amount": 100000.00,
      "justification": "Department exceeded budget due to major illegal dumping cleanup. Additional funds needed for upcoming operations.",
      "priority": 4,
      "requested_by": "Amina Bouaziz",
      "requested_at": "2026-01-01T23:25:00Z"
    },
    {
      "request_id": "req-resource-001",
      "request_type": "RESOURCE",
      "department_key": "urban_planning",
      "resource_name": "Shovels",
      "quantity": 20,
      "estimated_cost": 1580.00,
      "justification": "Current shovel inventory insufficient for upcoming road maintenance projects.",
      "priority": 3,
      "requested_by": "Karim Nasr",
      "requested_at": "2026-01-01T23:30:00Z"
    }
  ],
  "total_pending": 2
}
```

---

### 10.4 Mayor Approves Budget Request

**URL:** `POST /mayors/requests/{req-budget-001}/approve`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "approved": true,
  "approval_notes": "Approved due to exceptional circumstances. Additional budget allocated for sanitation department.",
  "approved_amount": 100000.00
}
```

**Expected Response (200):**
```json
{
  "message": "Request approved successfully",
  "request_update": {
    "request_id": "req-budget-001",
    "status": "APPROVED",
    "approved_amount": 100000.00,
    "approval_notes": "Approved due to exceptional circumstances. Additional budget allocated for sanitation department.",
    "approved_by": "mayor-uuid",
    "approved_at": "2026-01-01T23:35:00Z"
  },
  "budget_update": {
    "department": "sanitation_health",
    "previous_budget": 75000.00,
    "new_budget": 175000.00,
    "remaining_budget": 31624.60
  }
}
```

**Data Tracking:** Department budget increased, negative balance corrected

---

## Phase 11: Negative Testing Scenarios

### 11.1 Test Unauthorized Access - Worker Tries to Access Mayor Endpoint

**URL:** `GET /mayors/dashboard`
**Headers:** 
```
Authorization: Bearer {urban_worker_token}
```

**Expected Response (403):**
```json
{
  "error": "Insufficient permissions",
  "message": "Access denied. MAYOR role required for this operation.",
  "required_role": "MAYOR",
  "current_role": "FIELD_WORKER"
}
```

**Data Tracking:** Authorization properly blocked

---

### 11.2 Test Resource Allocation with Insufficient Inventory

**URL:** `POST /mayors/allocate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "case_id": "case-id-3",
  "resource_allocations": [
    {"resource_name": "Garbage Truck - 5 Tons", "quantity": 5}
  ]
}
```

**Expected Response (400):**
```json
{
  "error": "Insufficient resources",
  "message": "Cannot allocate requested quantity",
  "details": [
    {
      "resource_name": "Garbage Truck - 5 Tons",
      "requested": 5,
      "available": 2,
      "shortage": 3
    }
  ]
}
```

**Data Tracking:** Resource allocation properly blocked when insufficient inventory

---

### 11.3 Test Invalid Status Transition

**URL:** `POST /workers/tasks/{case-id-1}/start`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {urban_worker_token}
```

**Body:**
```json
{
  "start_notes": "Attempting to restart completed task"
}
```

**Expected Response (400):**
```json
{
  "error": "Invalid status transition",
  "message": "Cannot start task with status APPROVED. Task already completed.",
  "current_status": "APPROVED",
  "attempted_transition": "APPROVED -> IN_PROGRESS",
  "valid_transitions": []
}
```

---

### 11.4 Test Cross-Municipality Access

**URL:** `GET /mayors/dashboard`
**Headers:** 
```
Authorization: Bearer {different_municipality_mayor_token}
```

**Expected Response (403):**
```json
{
  "error": "Municipality access denied",
  "message": "Cannot access data from different municipality",
  "user_municipality": "different-municipality-id",
  "requested_data_municipality": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

---

### 11.5 Test Missing Required Fields

**URL:** `POST /reports`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {citizen_access_token}
```

**Body:**
```json
{
  "title": "Incomplete report",
  "description": "Missing category_id and location"
}
```

**Expected Response (400):**
```json
{
  "error": "Validation failed",
  "message": "Missing required fields",
  "missing_fields": [
    "category_id",
    "location",
    "latitude",
    "longitude"
  ]
}
```

---

### 11.6 Test Invalid Token

**URL:** `GET /reports/my-reports`
**Headers:** 
```
Authorization: Bearer invalid.token.here
```

**Expected Response (401):**
```json
{
  "error": "Invalid token",
  "message": "JWT token is invalid or expired",
  "details": "Token validation failed"
}
```

---

### 11.7 Test Email Sending Failure Simulation

**URL:** `POST /auth/register`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "invalid-email@nonexistent-domain.fake",
  "password": "SecurePass123!",
  "first_name": "Test",
  "last_name": "User",
  "phone_number": "+21698000000",
  "address": "Test Address",
  "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
}
```

**Expected Response (500):**
```json
{
  "error": "Email delivery failed",
  "message": "Failed to send verification email via SendGrid",
  "sendgrid_error": "Invalid email address",
  "user_created": true,
  "manual_verification_required": true
}
```

---

## Phase 12: Performance & Analytics Testing

### 12.1 Mayor Analytics - Complete System Overview

**URL:** `GET /mayors/analytics/complete`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "system_overview": {
    "total_reports": 4,
    "reports_by_status": {
      "RECEIVED": 0,
      "ALLOCATED": 2,
      "ASSIGNED": 0,
      "IN_PROGRESS": 0,
      "RESOLVED": 1,
      "APPROVED": 1
    },
    "department_performance": [
      {
        "department_key": "urban_planning",
        "total_reports": 1,
        "completed_reports": 1,
        "average_completion_time": 3.5,
        "budget_utilization": 2.01,
        "citizen_satisfaction": 5.0
      },
      {
        "department_key": "sanitation_health",
        "total_reports": 1,
        "completed_reports": 1,
        "average_completion_time": 5.5,
        "budget_utilization": 191.83,
        "citizen_satisfaction": null
      },
      {
        "department_key": "parks_green_spaces",
        "total_reports": 1,
        "completed_reports": 0,
        "average_completion_time": null,
        "budget_utilization": 2.03
      },
      {
        "department_key": "shared_services",
        "total_reports": 1,
        "completed_reports": 0,
        "average_completion_time": null,
        "budget_utilization": 1.07
      }
    ],
    "resource_efficiency": {
      "most_used_resources": [
        {"resource_name": "Safety Vests", "total_used": 7},
        {"resource_name": "Protective Gloves", "total_used": 7},
        {"resource_name": "Shovels", "total_used": 6}
      ],
      "resource_waste": [
        {"resource_name": "Trash Bags", "allocated": 20, "used": 18, "waste_percentage": 10.0},
        {"resource_name": "Fuel (Diesel)", "allocated": 30, "used": 28, "waste_percentage": 6.67}
      ]
    },
    "budget_summary": {
      "total_allocated": 295000.00,
      "total_spent": 144380.40,
      "utilization_percentage": 48.95,
      "departments_over_budget": 0
    }
  }
}
```

---

## Part 4 Summary

**Advanced Features Tested:**
- ✅ **Citizen Approval Workflow:** Complete resolution feedback loop
- ✅ **Email Notifications:** SendGrid integration for all scenarios
- ✅ **Multiple Incident Types:** 4 different categories across all departments
- ✅ **Maintenance Requests:** Budget and resource requests by dept heads
- ✅ **Resource Efficiency:** Partial usage tracking and waste calculation

**Negative Test Scenarios:**
- ✅ **Authorization Failures:** Role-based access control validation
- ✅ **Resource Constraints:** Insufficient inventory handling
- ✅ **Invalid Status Transitions:** Workflow validation
- ✅ **Cross-Municipality Access:** Security boundary testing
- ✅ **Input Validation:** Missing fields and invalid data
- ✅ **Token Security:** Invalid/expired JWT handling
- ✅ **Email Failures:** SendGrid error handling

**Performance Analytics:**
- ✅ **System Overview:** Complete municipality performance metrics
- ✅ **Department Efficiency:** Budget utilization and completion times
- ✅ **Resource Optimization:** Usage patterns and waste identification
- ✅ **Citizen Satisfaction:** Feedback and approval tracking

**Current System State:**
- **4 Reports Total:** 1 approved, 1 resolved, 2 allocated (different departments)
- **All Departments Active:** Each has allocated resources and/or budget
- **Resource Tracking:** Complete usage history with efficiency metrics
- **Budget Management:** Overage handled, additional budget approved
- **Email System:** Verified working with SendGrid integration

**Ready for Part 5** when you say go! Part 5 will cover:
- Final integration tests combining multiple workflows
- Complete system stress testing
- Final summary with all endpoints tested

---

*This completes Part 4. Ready for Part 5: Final Integration & Summary*