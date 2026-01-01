# Incivility Reporting API - Insomnia Test Documentation (Part 2/5)

## Phase 4: Mayor Resource Management & Budget Setup

### 4.1 Mayor Login

**URL:** `POST /auth/login`
**Headers:** 
```
Content-Type: application/json
```

**Body:**
```json
{
  "email": "mayor@tunis.municipality.tn",
  "password": "MayorSecure123!"
}
```

**Expected Response (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "official": {
    "id": "mayor-uuid",
    "email": "mayor@tunis.municipality.tn",
    "first_name": "Mohamed",
    "last_name": "Kassem",
    "role": "MAYOR",
    "municipality_id": "0d2e06b5-e3a7-421c-b45b-af2501809247"
  }
}
```

**Save for Later:** `mayor_access_token`

---

### 4.2 Mayor Dashboard Overview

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
    "pending_reports": 2,
    "reports_by_status": {
      "RECEIVED": 2,
      "ASSIGNED": 0,
      "IN_PROGRESS": 0,
      "RESOLVED": 0
    },
    "reports_by_department": {
      "urban_planning": 1,
      "sanitation_health": 1,
      "parks_green_spaces": 0,
      "shared_services": 0
    },
    "high_priority_reports": [
      {
        "case_id": "case-id-1",
        "title": "Large pothole on Avenue Habib Bourguiba",
        "priority_score": 5,
        "category": "pothole",
        "department_key": "urban_planning"
      },
      {
        "case_id": "case-id-2", 
        "title": "Illegal waste dumping behind market",
        "priority_score": 5,
        "category": "illegal_dumping",
        "department_key": "sanitation_health"
      }
    ]
  }
}
```

**Data Tracking:** Mayor can see all pending reports requiring resource allocation

---

### 4.3 View Department Budgets (Initially Empty)

**URL:** `GET /mayors/budgets`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "budgets": [
    {
      "department_key": "urban_planning",
      "total_budget": 0,
      "spent_budget": 0,
      "remaining_budget": 0,
      "budget_utilization": 0.0
    },
    {
      "department_key": "sanitation_health", 
      "total_budget": 0,
      "spent_budget": 0,
      "remaining_budget": 0,
      "budget_utilization": 0.0
    },
    {
      "department_key": "parks_green_spaces",
      "total_budget": 0,
      "spent_budget": 0, 
      "remaining_budget": 0,
      "budget_utilization": 0.0
    },
    {
      "department_key": "shared_services",
      "total_budget": 0,
      "spent_budget": 0,
      "remaining_budget": 0,
      "budget_utilization": 0.0
    }
  ]
}
```

**Data Tracking:** All departments start with 0 budget - mayor needs to allocate

---

### 4.4 Set Initial Department Budgets

**URL:** `POST /mayors/budgets`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "budgets": [
    {
      "department_key": "urban_planning",
      "total_budget": 50000.00
    },
    {
      "department_key": "sanitation_health",
      "total_budget": 75000.00
    },
    {
      "department_key": "parks_green_spaces", 
      "total_budget": 30000.00
    },
    {
      "department_key": "shared_services",
      "total_budget": 40000.00
    }
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Department budgets updated successfully",
  "budgets_updated": 4,
  "total_allocated": 195000.00,
  "budgets": [
    {
      "department_key": "urban_planning",
      "total_budget": 50000.00,
      "spent_budget": 0.00,
      "remaining_budget": 50000.00
    },
    {
      "department_key": "sanitation_health",
      "total_budget": 75000.00,
      "spent_budget": 0.00,
      "remaining_budget": 75000.00
    },
    {
      "department_key": "parks_green_spaces",
      "total_budget": 30000.00,
      "spent_budget": 0.00,
      "remaining_budget": 30000.00
    },
    {
      "department_key": "shared_services", 
      "total_budget": 40000.00,
      "spent_budget": 0.00,
      "remaining_budget": 40000.00
    }
  ]
}
```

**Data Tracking:** DepartmentBudget records created with initial amounts

---

### 4.5 View Resource Inventory (Initially All 0)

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
      "resource_type": "garbage_truck",
      "unit": "unit",
      "unit_cost": 141750.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "street-sweeper-uuid",
      "name": "Street Sweeping Machine", 
      "resource_type": "garbage_truck",
      "unit": "unit",
      "unit_cost": 110250.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "water-truck-uuid",
      "name": "Water Truck",
      "resource_type": "garbage_truck",
      "unit": "unit", 
      "unit_cost": 100800.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "trash-cans-uuid",
      "name": "Trash Cans/Bins",
      "resource_type": "equipment",
      "unit": "piece",
      "unit_cost": 473.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "brooms-uuid",
      "name": "Brooms",
      "resource_type": "equipment",
      "unit": "piece",
      "unit_cost": 47.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "shovels-uuid", 
      "name": "Shovels",
      "resource_type": "equipment",
      "unit": "piece",
      "unit_cost": 79.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "wheelbarrows-uuid",
      "name": "Wheelbarrows", 
      "resource_type": "equipment",
      "unit": "piece",
      "unit_cost": 252.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "safety-vests-uuid",
      "name": "Safety Vests",
      "resource_type": "equipment",
      "unit": "piece",
      "unit_cost": 63.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "gloves-uuid",
      "name": "Protective Gloves",
      "resource_type": "equipment", 
      "unit": "pair",
      "unit_cost": 25.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "masks-uuid",
      "name": "Face Masks",
      "resource_type": "equipment",
      "unit": "box",
      "unit_cost": 95.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "diesel-uuid",
      "name": "Fuel (Diesel)",
      "resource_type": "consumable",
      "unit": "liter",
      "unit_cost": 4.70,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "detergent-uuid",
      "name": "Detergent (Industrial)",
      "resource_type": "consumable",
      "unit": "liter",
      "unit_cost": 25.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "disinfectant-uuid",
      "name": "Disinfectant",
      "resource_type": "consumable",
      "unit": "liter",
      "unit_cost": 38.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "trash-bags-uuid",
      "name": "Trash Bags",
      "resource_type": "consumable",
      "unit": "pack",
      "unit_cost": 79.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "uniforms-uuid",
      "name": "Uniforms",
      "resource_type": "consumable",
      "unit": "piece",
      "unit_cost": 142.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    },
    {
      "resource_id": "engine-oil-uuid",
      "name": "Engine Oil",
      "resource_type": "consumable",
      "unit": "liter",
      "unit_cost": 19.00,
      "quantity_on_hand": 0,
      "quantity_allocated": 0,
      "quantity_available": 0,
      "total_value": 0.00
    }
  ],
  "total_inventory_value": 0.00
}
```

**Data Tracking:** All 16 resources shown with 0 quantities - mayor needs to purchase initial inventory

---

### 4.6 Purchase Initial Resource Inventory

**URL:** `POST /mayors/resources/purchase`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "purchases": [
    {"resource_name": "Garbage Truck - 5 Tons", "quantity": 2},
    {"resource_name": "Water Truck", "quantity": 1},
    {"resource_name": "Trash Cans/Bins", "quantity": 50},
    {"resource_name": "Brooms", "quantity": 100},
    {"resource_name": "Shovels", "quantity": 80},
    {"resource_name": "Wheelbarrows", "quantity": 25},
    {"resource_name": "Safety Vests", "quantity": 200},
    {"resource_name": "Protective Gloves", "quantity": 300},
    {"resource_name": "Face Masks", "quantity": 50},
    {"resource_name": "Fuel (Diesel)", "quantity": 5000},
    {"resource_name": "Detergent (Industrial)", "quantity": 200},
    {"resource_name": "Disinfectant", "quantity": 150},
    {"resource_name": "Trash Bags", "quantity": 500},
    {"resource_name": "Uniforms", "quantity": 100},
    {"resource_name": "Engine Oil", "quantity": 200}
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Resource purchases completed successfully",
  "total_cost": 548255.00,
  "purchases_made": 15,
  "updated_inventory": [
    {
      "resource_name": "Garbage Truck - 5 Tons",
      "purchased_quantity": 2,
      "unit_cost": 141750.00,
      "total_cost": 283500.00,
      "new_total_quantity": 2
    },
    {
      "resource_name": "Water Truck",
      "purchased_quantity": 1,
      "unit_cost": 100800.00,
      "total_cost": 100800.00,
      "new_total_quantity": 1
    },
    {
      "resource_name": "Trash Cans/Bins", 
      "purchased_quantity": 50,
      "unit_cost": 473.00,
      "total_cost": 23650.00,
      "new_total_quantity": 50
    },
    {
      "resource_name": "Brooms",
      "purchased_quantity": 100,
      "unit_cost": 47.00,
      "total_cost": 4700.00,
      "new_total_quantity": 100
    },
    {
      "resource_name": "Shovels",
      "purchased_quantity": 80,
      "unit_cost": 79.00,
      "total_cost": 6320.00,
      "new_total_quantity": 80
    },
    {
      "resource_name": "Wheelbarrows",
      "purchased_quantity": 25,
      "unit_cost": 252.00,
      "total_cost": 6300.00,
      "new_total_quantity": 25
    },
    {
      "resource_name": "Safety Vests",
      "purchased_quantity": 200,
      "unit_cost": 63.00,
      "total_cost": 12600.00,
      "new_total_quantity": 200
    },
    {
      "resource_name": "Protective Gloves",
      "purchased_quantity": 300,
      "unit_cost": 25.00,
      "total_cost": 7500.00,
      "new_total_quantity": 300
    },
    {
      "resource_name": "Face Masks",
      "purchased_quantity": 50,
      "unit_cost": 95.00,
      "total_cost": 4750.00,
      "new_total_quantity": 50
    },
    {
      "resource_name": "Fuel (Diesel)",
      "purchased_quantity": 5000,
      "unit_cost": 4.70,
      "total_cost": 23500.00,
      "new_total_quantity": 5000
    },
    {
      "resource_name": "Detergent (Industrial)",
      "purchased_quantity": 200,
      "unit_cost": 25.00,
      "total_cost": 5000.00,
      "new_total_quantity": 200
    },
    {
      "resource_name": "Disinfectant",
      "purchased_quantity": 150,
      "unit_cost": 38.00,
      "total_cost": 5700.00,
      "new_total_quantity": 150
    },
    {
      "resource_name": "Trash Bags",
      "purchased_quantity": 500,
      "unit_cost": 79.00,
      "total_cost": 39500.00,
      "new_total_quantity": 500
    },
    {
      "resource_name": "Uniforms",
      "purchased_quantity": 100,
      "unit_cost": 142.00,
      "total_cost": 14200.00,
      "new_total_quantity": 100
    },
    {
      "resource_name": "Engine Oil",
      "purchased_quantity": 200,
      "unit_cost": 19.00,
      "total_cost": 3800.00,
      "new_total_quantity": 200
    }
  ]
}
```

**Data Tracking:** 
- Municipality inventory updated with purchased quantities
- All quantity_on_hand and quantity_available set to purchased amounts
- Total inventory value: 548,255.00 TND

---

### 4.7 View Pending Reports for Allocation

**URL:** `GET /mayors/reports/pending`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "pending_reports": [
    {
      "case_id": "case-id-1",
      "title": "Large pothole on Avenue Habib Bourguiba",
      "category_id": "450a69ac-0d96-47b5-b22b-80e54196ca78",
      "category_key": "pothole",
      "department_key": "urban_planning",
      "priority_score": 5,
      "severity": 4,
      "status": "RECEIVED",
      "location": "Avenue Habib Bourguiba, near République intersection",
      "created_at": "2026-01-01T15:30:00Z",
      "citizen_name": "Ahmed Ben Ali"
    },
    {
      "case_id": "case-id-2",
      "title": "Illegal waste dumping behind market",
      "category_id": "eacbe70c-2be3-44e4-9428-33b183191ca6",
      "category_key": "illegal_dumping",
      "department_key": "sanitation_health",
      "priority_score": 5,
      "severity": 5,
      "status": "RECEIVED", 
      "location": "Behind Central Market, Rue Ibn Khaldoun",
      "created_at": "2026-01-01T15:35:00Z",
      "citizen_name": "Ahmed Ben Ali"
    }
  ],
  "total_pending": 2
}
```

**Data Tracking:** Both reports still in RECEIVED status, ready for resource allocation

---

### 4.8 Allocate Resources for Pothole Report

**URL:** `POST /mayors/allocate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "case_id": "case-id-1",
  "resource_allocations": [
    {"resource_name": "Shovels", "quantity": 3},
    {"resource_name": "Wheelbarrows", "quantity": 2},
    {"resource_name": "Safety Vests", "quantity": 3},
    {"resource_name": "Protective Gloves", "quantity": 3}
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Resources allocated successfully",
  "case_id": "case-id-1",
  "allocations": [
    {
      "resource_name": "Shovels",
      "allocated_quantity": 3,
      "unit_cost": 79.00,
      "total_cost": 237.00
    },
    {
      "resource_name": "Wheelbarrows", 
      "allocated_quantity": 2,
      "unit_cost": 252.00,
      "total_cost": 504.00
    },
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
    }
  ],
  "total_allocation_cost": 1005.00,
  "report_status": "ALLOCATED",
  "allocated_to_department": "urban_planning"
}
```

**Data Tracking:**
- Report status changed: RECEIVED → ALLOCATED
- Resource quantities allocated (removed from available, added to allocated)
- IncidentResourceUsage records created with allocated quantities

---

### 4.9 Allocate Resources for Illegal Dumping Report

**URL:** `POST /mayors/allocate`
**Headers:** 
```
Content-Type: application/json
Authorization: Bearer {mayor_access_token}
```

**Body:**
```json
{
  "case_id": "case-id-2",
  "resource_allocations": [
    {"resource_name": "Garbage Truck - 5 Tons", "quantity": 1},
    {"resource_name": "Brooms", "quantity": 4},
    {"resource_name": "Shovels", "quantity": 3},
    {"resource_name": "Trash Bags", "quantity": 20},
    {"resource_name": "Safety Vests", "quantity": 4},
    {"resource_name": "Protective Gloves", "quantity": 4},
    {"resource_name": "Face Masks", "quantity": 1},
    {"resource_name": "Fuel (Diesel)", "quantity": 30},
    {"resource_name": "Disinfectant", "quantity": 5}
  ]
}
```

**Expected Response (200):**
```json
{
  "message": "Resources allocated successfully",
  "case_id": "case-id-2",
  "allocations": [
    {
      "resource_name": "Garbage Truck - 5 Tons",
      "allocated_quantity": 1,
      "unit_cost": 141750.00,
      "total_cost": 141750.00
    },
    {
      "resource_name": "Brooms",
      "allocated_quantity": 4,
      "unit_cost": 47.00,
      "total_cost": 188.00
    },
    {
      "resource_name": "Shovels",
      "allocated_quantity": 3,
      "unit_cost": 79.00,
      "total_cost": 237.00
    },
    {
      "resource_name": "Trash Bags",
      "allocated_quantity": 20,
      "unit_cost": 79.00,
      "total_cost": 1580.00
    },
    {
      "resource_name": "Safety Vests",
      "allocated_quantity": 4,
      "unit_cost": 63.00,
      "total_cost": 252.00
    },
    {
      "resource_name": "Protective Gloves", 
      "allocated_quantity": 4,
      "unit_cost": 25.00,
      "total_cost": 100.00
    },
    {
      "resource_name": "Face Masks",
      "allocated_quantity": 1,
      "unit_cost": 95.00,
      "total_cost": 95.00
    },
    {
      "resource_name": "Fuel (Diesel)",
      "allocated_quantity": 30,
      "unit_cost": 4.70,
      "total_cost": 141.00
    },
    {
      "resource_name": "Disinfectant",
      "allocated_quantity": 5,
      "unit_cost": 38.00,
      "total_cost": 190.00
    }
  ],
  "total_allocation_cost": 144533.00,
  "report_status": "ALLOCATED", 
  "allocated_to_department": "sanitation_health"
}
```

**Data Tracking:**
- Report status: RECEIVED → ALLOCATED
- Higher cost allocation due to truck requirement
- Resources allocated to sanitation_health department

---

### 4.10 View Updated Resource Inventory After Allocations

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
      "quantity_allocated": 1,
      "quantity_available": 1,
      "total_value": 283500.00
    },
    {
      "resource_id": "shovels-uuid",
      "name": "Shovels", 
      "quantity_on_hand": 80,
      "quantity_allocated": 6,
      "quantity_available": 74,
      "total_value": 6320.00
    },
    {
      "resource_id": "wheelbarrows-uuid",
      "name": "Wheelbarrows",
      "quantity_on_hand": 25,
      "quantity_allocated": 2,
      "quantity_available": 23,
      "total_value": 6300.00
    },
    {
      "resource_id": "safety-vests-uuid",
      "name": "Safety Vests",
      "quantity_on_hand": 200,
      "quantity_allocated": 7,
      "quantity_available": 193,
      "total_value": 12600.00
    },
    {
      "resource_id": "gloves-uuid",
      "name": "Protective Gloves",
      "quantity_on_hand": 300,
      "quantity_allocated": 7,
      "quantity_available": 293,
      "total_value": 7500.00
    },
    {
      "resource_id": "brooms-uuid",
      "name": "Brooms",
      "quantity_on_hand": 100,
      "quantity_allocated": 4,
      "quantity_available": 96,
      "total_value": 4700.00
    },
    {
      "resource_id": "trash-bags-uuid",
      "name": "Trash Bags",
      "quantity_on_hand": 500,
      "quantity_allocated": 20,
      "quantity_available": 480,
      "total_value": 39500.00
    },
    {
      "resource_id": "masks-uuid",
      "name": "Face Masks",
      "quantity_on_hand": 50,
      "quantity_allocated": 1,
      "quantity_available": 49,
      "total_value": 4750.00
    },
    {
      "resource_id": "diesel-uuid",
      "name": "Fuel (Diesel)",
      "quantity_on_hand": 5000,
      "quantity_allocated": 30,
      "quantity_available": 4970,
      "total_value": 23500.00
    },
    {
      "resource_id": "disinfectant-uuid",
      "name": "Disinfectant",
      "quantity_on_hand": 150,
      "quantity_allocated": 5,
      "quantity_available": 145,
      "total_value": 5700.00
    }
  ],
  "total_inventory_value": 548255.00,
  "total_allocated_value": 145538.00
}
```

**Data Tracking:** Resources properly allocated, available quantities reduced

---

### 4.11 View Updated Department Budgets (Post-Allocation)

**URL:** `GET /mayors/budgets`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "budgets": [
    {
      "department_key": "urban_planning",
      "total_budget": 50000.00,
      "spent_budget": 0.00,
      "remaining_budget": 50000.00,
      "allocated_resources_value": 1005.00,
      "budget_utilization": 0.0
    },
    {
      "department_key": "sanitation_health",
      "total_budget": 75000.00,
      "spent_budget": 0.00,
      "remaining_budget": 75000.00,
      "allocated_resources_value": 144533.00,
      "budget_utilization": 0.0
    },
    {
      "department_key": "parks_green_spaces",
      "total_budget": 30000.00,
      "spent_budget": 0.00,
      "remaining_budget": 30000.00,
      "allocated_resources_value": 0.00,
      "budget_utilization": 0.0
    },
    {
      "department_key": "shared_services",
      "total_budget": 40000.00,
      "spent_budget": 0.00,
      "remaining_budget": 40000.00,
      "allocated_resources_value": 0.00,
      "budget_utilization": 0.0
    }
  ],
  "total_budget": 195000.00,
  "total_spent": 0.00,
  "total_allocated_value": 145538.00
}
```

**Data Tracking:** Budgets show resource allocations but no spending yet (happens at resolution)

---

### 4.12 Mayor Analytics - Resource Usage

**URL:** `GET /mayors/analytics/resources`
**Headers:** 
```
Authorization: Bearer {mayor_access_token}
```

**Expected Response (200):**
```json
{
  "resource_usage_summary": {
    "total_resources": 16,
    "resources_in_use": 10,
    "most_used_resources": [
      {
        "resource_name": "Safety Vests",
        "total_allocated": 7,
        "allocated_percentage": 3.5
      },
      {
        "resource_name": "Protective Gloves",
        "total_allocated": 7,
        "allocated_percentage": 2.3
      },
      {
        "resource_name": "Shovels",
        "total_allocated": 6,
        "allocated_percentage": 7.5
      }
    ],
    "resource_allocation_by_department": {
      "urban_planning": {
        "total_cost": 1005.00,
        "resource_count": 4
      },
      "sanitation_health": {
        "total_cost": 144533.00,
        "resource_count": 9
      }
    }
  }
}
```

---

## Part 2 Summary

**Mayor Actions Completed:**
- ✅ Budget allocation (195,000 TND total across 4 departments)
- ✅ Resource inventory purchase (548,255 TND, all 16 resource types)
- ✅ Resource allocation for 2 reports (145,538 TND total allocated)

**Current System State:**
- Case 1 (Pothole): Status ALLOCATED, Department: urban_planning (1,005 TND)
- Case 2 (Illegal Dumping): Status ALLOCATED, Department: sanitation_health (144,533 TND)

**Resource Tracking:**
- Garbage truck: 1/2 allocated
- Equipment: Multiple items allocated across both reports  
- Consumables: Fuel, bags, disinfectant allocated

**Budget Status:**
- Urban Planning: 50,000 TND budget, 1,005 TND allocated resources
- Sanitation: 75,000 TND budget, 144,533 TND allocated resources
- Parks: 30,000 TND budget, 0 allocated
- Shared Services: 40,000 TND budget, 0 allocated

**Next Phase:** Department Head assignment workflow

---

*This completes Part 2. Ready for Part 3: Department Head Assignment & Worker Management*