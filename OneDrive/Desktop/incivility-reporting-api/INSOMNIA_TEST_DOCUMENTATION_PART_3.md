# Incivility Reporting API - Insomnia Test Documentation (Part 3/5)

## Phase 5: Department Head Assignment Workflow

### 5.1 Urban Planning Department Head Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "urban.head@tunis.municipality.tn",
  "password": "DeptHead123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "urban-head-uuid",
    "email": "urban.head@tunis.municipality.tn",
    "first_name": "Karim",
    "last_name": "Nasr",
    "role": "DEPT_HEAD",
    "department_key": "urban_planning",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `urban_head_token`

---

### 5.2 View Department Assigned Reports

**URL:** `GET /dept-heads/reports`
**Headers:** 
```
Authorization: Bearer {urban_head_token}
```

**Expected Response (200):**
```json
{
  "assigned_reports": [
    {
      "case_id": "case-id-1",
      "title": "Large pothole on Avenue Habib Bourguiba",
      "category_key": "pothole",
      "status": "ALLOCATED",
      "priority_score": 5,
      "severity": 4,
      "location": "Avenue Habib Bourguiba, near République intersection",
      "citizen_name": "Ahmed Ben Ali",
      "allocated_resources": [
        {"resource_name": "Shovels", "quantity": 3},
        {"resource_name": "Wheelbarrows", "quantity": 2},
        {"resource_name": "Safety Vests", "quantity": 3},
        {"resource_name": "Protective Gloves", "quantity": 3}
      ],
      "total_resource_cost": 1005.00,
      "created_at": "2026-01-01T15:30:00Z",
      "assigned_worker": null
    }
  ],
  "total_reports": 1,
  "pending_assignment": 1
}
```

**Data Tracking:** Dept head sees report allocated by mayor, ready for worker assignment

---

### 5.3 View Available Workers in Department

**URL:** `GET /dept-heads/workers`
**Headers:** 
```
Authorization: Bearer {urban_head_token}
```

**Expected Response (200):**
```json
{
  "available_workers": [
    {
      "id": "urban-worker-uuid",
      "email": "worker.urban@tunis.municipality.tn",
      "first_name": "Youssef",
      "last_name": "Mejri",
      "department_key": "urban_planning",
      "current_tasks": 0,
      "is_available": true
    }
  ],
  "total_workers": 1
}
```

**Data Tracking:** Shows available workers in urban planning department

---

### 5.4 Assign Pothole Report to Worker

**URL:** `POST /dept-heads/incidents/{case-id-1}/assign`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {urban_head_token}
```

**Body:**
```json
{
  "worker_id": "urban-worker-uuid",
  "instructions": "Priority repair - large pothole causing vehicle damage. Use allocated equipment and fill properly.",
  "estimated_completion_hours": 4
}
```

**Expected Response (200):**
```json
{
  "message": "Incident assigned successfully",
  "assignment": {
    "case_id": "case-id-1",
    "assigned_to": "urban-worker-uuid",
    "assigned_by": "urban-head-uuid",
    "worker_name": "Youssef Mejri",
    "instructions": "Priority repair - large pothole causing vehicle damage. Use allocated equipment and fill properly.",
    "estimated_completion_hours": 4,
    "assigned_at": "2026-01-01T16:00:00Z"
  },
  "updated_status": "ASSIGNED"
}
```

**Data Tracking:**
- Report status: ALLOCATED → ASSIGNED
- Worker assignment recorded
- Assignment details saved

---

### 5.5 Sanitation Department Head Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "sanitation.head@tunis.municipality.tn",
  "password": "DeptHead123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "sanitation-head-uuid",
    "email": "sanitation.head@tunis.municipality.tn",
    "first_name": "Amina",
    "last_name": "Bouaziz",
    "role": "DEPT_HEAD",
    "department_key": "sanitation_health",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `sanitation_head_token`

---

### 5.6 Assign Illegal Dumping Report to Worker

**URL:** `POST /dept-heads/incidents/{case-id-2}/assign`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {sanitation_head_token}
```

**Body:**
```json
{
  "worker_id": "sanitation-worker-uuid",
  "instructions": "Major cleanup operation - construction waste illegally dumped. Use truck and all safety equipment. Disinfect area after removal.",
  "estimated_completion_hours": 6
}
```

**Expected Response (200):**
```json
{
  "message": "Incident assigned successfully",
  "assignment": {
    "case_id": "case-id-2",
    "assigned_to": "sanitation-worker-uuid",
    "assigned_by": "sanitation-head-uuid",
    "worker_name": "Leila Jaziri",
    "instructions": "Major cleanup operation - construction waste illegally dumped. Use truck and all safety equipment. Disinfect area after removal.",
    "estimated_completion_hours": 6,
    "assigned_at": "2026-01-01T16:05:00Z"
  },
  "updated_status": "ASSIGNED"
}
```

**Data Tracking:** Both reports now assigned to field workers

---

### 5.7 Department Head Analytics - Urban Planning

**URL:** `GET /dept-heads/analytics`
**Headers:** 
```
Authorization: Bearer {urban_head_token}
```

**Expected Response (200):**
```json
{
  "department_analytics": {
    "department_key": "urban_planning",
    "reports_summary": {
      "total_reports": 1,
      "assigned_reports": 1,
      "completed_reports": 0,
      "average_completion_time": null
    },
    "worker_performance": [
      {
        "worker_id": "urban-worker-uuid",
        "worker_name": "Youssef Mejri",
        "active_tasks": 1,
        "completed_tasks": 0,
        "average_completion_time": null
      }
    ],
    "resource_utilization": {
      "allocated_resources_value": 1005.00,
      "most_used_resources": [
        {"resource_name": "Shovels", "quantity": 3},
        {"resource_name": "Safety Vests", "quantity": 3},
        {"resource_name": "Protective Gloves", "quantity": 3}
      ]
    }
  }
}
```

---

## Phase 6: Field Worker Task Management

### 6.1 Urban Planning Worker Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "worker.urban@tunis.municipality.tn",
  "password": "Worker123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "urban-worker-uuid",
    "email": "worker.urban@tunis.municipality.tn",
    "first_name": "Youssef",
    "last_name": "Mejri",
    "role": "FIELD_WORKER",
    "department_key": "urban_planning",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `urban_worker_token`

---

### 6.2 View Assigned Tasks

**URL:** `GET /workers/tasks`
**Headers:** 
```
Authorization: Bearer {urban_worker_token}
```

**Expected Response (200):**
```json
{
  "assigned_tasks": [
    {
      "case_id": "case-id-1",
      "title": "Large pothole on Avenue Habib Bourguiba",
      "category_key": "pothole",
      "status": "ASSIGNED",
      "priority_score": 5,
      "location": "Avenue Habib Bourguiba, near République intersection",
      "instructions": "Priority repair - large pothole causing vehicle damage. Use allocated equipment and fill properly.",
      "estimated_completion_hours": 4,
      "assigned_at": "2026-01-01T16:00:00Z",
      "allocated_resources": [
        {"resource_name": "Shovels", "quantity": 3},
        {"resource_name": "Wheelbarrows", "quantity": 2},
        {"resource_name": "Safety Vests", "quantity": 3},
        {"resource_name": "Protective Gloves", "quantity": 3}
      ],
      "citizen_contact": {
        "name": "Ahmed Ben Ali",
        "phone": "+21698123456"
      }
    }
  ],
  "total_tasks": 1
}
```

**Data Tracking:** Worker sees assigned task with resources and instructions

---

### 6.3 Start Working on Pothole Task

**URL:** `POST /workers/tasks/{case-id-1}/start`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {urban_worker_token}
```

**Body:**
```json
{
  "start_notes": "Arrived on site. Pothole confirmed as reported - approximately 1.5m diameter, 30cm deep. Beginning repair work."
}
```

**Expected Response (200):**
```json
{
  "message": "Task started successfully",
  "task_update": {
    "case_id": "case-id-1",
    "status": "IN_PROGRESS",
    "started_at": "2026-01-01T16:15:00Z",
    "start_notes": "Arrived on site. Pothole confirmed as reported - approximately 1.5m diameter, 30cm deep. Beginning repair work.",
    "worker_id": "urban-worker-uuid"
  }
}
```

**Data Tracking:**
- Report status: ASSIGNED → IN_PROGRESS
- Start time and notes recorded

---

### 6.4 Submit Task Completion with Resource Usage

**URL:** `POST /workers/tasks/{case-id-1}/complete`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {urban_worker_token}
```

**Body:**
```json
{
  "completion_notes": "Pothole repair completed successfully. Filled with asphalt mix, compacted and sealed. Road surface restored. Area cleaned.",
  "actual_hours": 3.5,
  "resource_usage": [
    {"resource_name": "Shovels", "quantity_used": 3},
    {"resource_name": "Wheelbarrows", "quantity_used": 2},
    {"resource_name": "Safety Vests", "quantity_used": 3},
    {"resource_name": "Protective Gloves", "quantity_used": 3}
  ],
  "photos": [
    "https://example.com/photos/pothole-before.jpg",
    "https://example.com/photos/pothole-after.jpg"
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Task completed successfully",
  "completion": {
    "case_id": "case-id-1",
    "status": "RESOLVED",
    "completed_at": "2026-01-01T19:45:00Z",
    "completion_notes": "Pothole repair completed successfully. Filled with asphalt mix, compacted and sealed. Road surface restored. Area cleaned.",
    "actual_hours": 3.5,
    "total_cost_incurred": 1005.00
  },
  "resource_usage_recorded": [
    {
      "resource_name": "Shovels",
      "allocated": 3,
      "used": 3,
      "cost": 237.00
    },
    {
      "resource_name": "Wheelbarrows", 
      "allocated": 2,
      "used": 2,
      "cost": 504.00
    },
    {
      "resource_name": "Safety Vests",
      "allocated": 3,
      "used": 3,
      "cost": 189.00
    },
    {
      "resource_name": "Protective Gloves",
      "allocated": 3,
      "used": 3,
      "cost": 75.00
    }
  ],
  "budget_impact": {
    "department": "urban_planning",
    "cost_deducted": 1005.00,
    "remaining_budget": 48995.00
  }
}
```

**Data Tracking:**
- Report status: IN_PROGRESS → RESOLVED
- Actual resource usage recorded in IncidentResourceUsage
- Budget deducted: DepartmentBudget.spent_budget += 1005.00
- Inventory updated: quantity_allocated reduced (resources "consumed")

---

### 6.5 Sanitation Worker Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "worker.sanitation@tunis.municipality.tn",
  "password": "Worker123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "sanitation-worker-uuid",
    "email": "worker.sanitation@tunis.municipality.tn",
    "first_name": "Leila",
    "last_name": "Jaziri",
    "role": "FIELD_WORKER",
    "department_key": "sanitation_health",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `sanitation_worker_token`

---

### 6.6 Start Illegal Dumping Cleanup

**URL:** `POST /workers/tasks/{case-id-2}/start`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {sanitation_worker_token}
```

**Body:**
```json
{
  "start_notes": "Arrived at illegal dumping site. Large pile of construction debris confirmed. Truck positioned, beginning removal operation."
}
```

**Expected Response (200):**
```json
{
  "message": "Task started successfully",
  "task_update": {
    "case_id": "case-id-2",
    "status": "IN_PROGRESS",
    "started_at": "2026-01-01T16:30:00Z",
    "start_notes": "Arrived at illegal dumping site. Large pile of construction debris confirmed. Truck positioned, beginning removal operation.",
    "worker_id": "sanitation-worker-uuid"
  }
}
```

---

### 6.7 Complete Illegal Dumping Cleanup

**URL:** `POST /workers/tasks/{case-id-2}/complete`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {sanitation_worker_token}
```

**Body:**
```json
{
  "completion_notes": "All construction waste removed and disposed of at authorized facility. Area swept clean and disinfected. Site restored to original condition.",
  "actual_hours": 5.5,
  "resource_usage": [
    {"resource_name": "Garbage Truck - 5 Tons", "quantity_used": 1},
    {"resource_name": "Brooms", "quantity_used": 4},
    {"resource_name": "Shovels", "quantity_used": 3},
    {"resource_name": "Trash Bags", "quantity_used": 18},
    {"resource_name": "Safety Vests", "quantity_used": 4},
    {"resource_name": "Protective Gloves", "quantity_used": 4},
    {"resource_name": "Face Masks", "quantity_used": 1},
    {"resource_name": "Fuel (Diesel)", "quantity_used": 28},
    {"resource_name": "Disinfectant", "quantity_used": 4}
  ],
  "photos": [
    "https://example.com/photos/dumping-before.jpg",
    "https://example.com/photos/dumping-cleanup.jpg",
    "https://example.com/photos/dumping-after.jpg"
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Task completed successfully",
  "completion": {
    "case_id": "case-id-2",
    "status": "RESOLVED",
    "completed_at": "2026-01-01T22:00:00Z",
    "completion_notes": "All construction waste removed and disposed of at authorized facility. Area swept clean and disinfected. Site restored to original condition.",
    "actual_hours": 5.5,
    "total_cost_incurred": 143375.40
  },
  "resource_usage_recorded": [
    {
      "resource_name": "Garbage Truck - 5 Tons",
      "allocated": 1,
      "used": 1,
      "cost": 141750.00
    },
    {
      "resource_name": "Brooms",
      "allocated": 4,
      "used": 4,
      "cost": 188.00
    },
    {
      "resource_name": "Shovels", 
      "allocated": 3,
      "used": 3,
      "cost": 237.00
    },
    {
      "resource_name": "Trash Bags",
      "allocated": 20,
      "used": 18,
      "cost": 1422.00
    },
    {
      "resource_name": "Safety Vests",
      "allocated": 4,
      "used": 4,
      "cost": 252.00
    },
    {
      "resource_name": "Protective Gloves",
      "allocated": 4,
      "used": 4,
      "cost": 100.00
    },
    {
      "resource_name": "Face Masks",
      "allocated": 1,
      "used": 1,
      "cost": 95.00
    },
    {
      "resource_name": "Fuel (Diesel)",
      "allocated": 30,
      "used": 28,
      "cost": 131.60
    },
    {
      "resource_name": "Disinfectant",
      "allocated": 5,
      "used": 4,
      "cost": 152.00
    }
  ],
  "budget_impact": {
    "department": "sanitation_health",
    "cost_deducted": 143375.40,
    "remaining_budget": -68375.40,
    "budget_exceeded": true,
    "overage_amount": 68375.40
  }
}
```

**Data Tracking:**
- Report status: IN_PROGRESS → RESOLVED
- Actual usage < allocated for some items (trash bags: used 18/20, fuel: used 28/30)
- Budget exceeded for sanitation department (important for testing)
- Inventory properly updated with actual usage

---

### 6.8 Worker Task History

**URL:** `GET /workers/tasks/history`
**Headers:** 
```
Authorization: Bearer {urban_worker_token}
```

**Expected Response (200):**
```json
{
  "completed_tasks": [
    {
      "case_id": "case-id-1",
      "title": "Large pothole on Avenue Habib Bourguiba",
      "completed_at": "2026-01-01T19:45:00Z",
      "actual_hours": 3.5,
      "total_cost": 1005.00,
      "status": "RESOLVED"
    }
  ],
  "performance_summary": {
    "total_completed": 1,
    "average_completion_time": 3.5,
    "total_cost_managed": 1005.00,
    "efficiency_rating": "On Time"
  }
}
```

---

## Phase 7: Post-Resolution Verification

### 7.1 Mayor Dashboard After Completions

**URL:** `GET /mayors/dashboard`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "summary": {
    "total_reports": 2,
    "pending_reports": 0,
    "reports_by_status": {
      "RECEIVED": 0,
      "ASSIGNED": 0,
      "IN_PROGRESS": 0,
      "RESOLVED": 2
    },
    "reports_by_department": {
      "urban_planning": 1,
      "sanitation_health": 1,
      "parks_green_spaces": 0,
      "shared_services": 0
    },
    "budget_alerts": [
      {
        "department": "sanitation_health",
        "alert_type": "BUDGET_EXCEEDED",
        "current_spent": 143375.40,
        "total_budget": 75000.00,
        "overage": 68375.40
      }
    ]
  }
}
```

**Data Tracking:** Mayor sees both tasks completed, budget exceeded alert for sanitation

---

### 7.2 Updated Resource Inventory After Completions

**URL:** `GET /mayors/resources`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "resources": [
    {
      "resource_id": "garbage-truck-uuid",
      "name": "Garbage Truck - 5 Tons",
      "quantity_on_hand": 2,
      "quantity_allocated": 0,
      "quantity_available": 2,
      "total_value": 283500.00,
      "usage_history": {
        "total_used": 1,
        "last_used": "2026-01-01T22:00:00Z"
      }
    },
    {
      "resource_id": "shovels-uuid", 
      "name": "Shovels",
      "quantity_on_hand": 80,
      "quantity_allocated": 0,
      "quantity_available": 80,
      "total_value": 6320.00,
      "usage_history": {
        "total_used": 6,
        "last_used": "2026-01-01T22:00:00Z"
      }
    },
    {
      "resource_id": "trash-bags-uuid",
      "name": "Trash Bags",
      "quantity_on_hand": 500,
      "quantity_allocated": 0,
      "quantity_available": 498,
      "total_value": 39342.00,
      "usage_history": {
        "total_used": 18,
        "remaining_from_allocation": 2
      }
    },
    {
      "resource_id": "diesel-uuid",
      "name": "Fuel (Diesel)",
      "quantity_on_hand": 5000,
      "quantity_allocated": 0,
      "quantity_available": 4972,
      "total_value": 23368.40,
      "usage_history": {
        "total_used": 28,
        "remaining_from_allocation": 2
      }
    }
  ],
  "total_inventory_value": 546080.60,
  "total_consumed_value": 144380.40
}
```

**Data Tracking:**
- Allocated quantities returned to available (task completed)
- Some items show partial usage (trash bags, fuel)
- Total inventory value reduced by consumed resources

---

## Part 3 Summary

**Workflow Completed:**
- ✅ **Department Head Assignment:** Both reports assigned to field workers
- ✅ **Worker Task Management:** Tasks started and completed with actual resource tracking
- ✅ **Resource Usage Recording:** Actual vs allocated quantities tracked
- ✅ **Budget Impact:** Real budget deduction, including overage scenario

**Key Scenarios Demonstrated:**
1. **Efficient Task:** Urban Planning - completed on time, under budget
2. **Budget Overage:** Sanitation - exceeded department budget by 68,375 TND
3. **Partial Resource Usage:** Some items not fully consumed (trash bags, fuel)
4. **Complete Workflow:** RECEIVED → ALLOCATED → ASSIGNED → IN_PROGRESS → RESOLVED

**Current System State:**
- **2 Completed Reports:** Both resolved with full resource tracking
- **Budget Status:** Urban Planning: 1,005 TND spent, Sanitation: 143,375 TND spent (exceeded)
- **Resource Inventory:** Updated with actual usage, unused allocations returned
- **Performance Data:** Worker efficiency and completion metrics tracked

**Ready for Part 4** when you say go! Part 4 will cover:
- Citizen notification and approval workflow
- Additional report types and negative test scenarios
- Maintenance requests and resource requests

---

*This completes Part 3. Ready for Part 4: Advanced Features & Negative Testing*