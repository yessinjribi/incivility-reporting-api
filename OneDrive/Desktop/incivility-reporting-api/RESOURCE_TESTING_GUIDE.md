# Resource Management Testing Guide

## Setup
1. Run migrations: `python migrations/versions/h4k9m6p1l3n8_...`
2. Run seed: `python seed_data.py`
3. Get MAYOR JWT token from authentication

---

## Testing Order

### 1️⃣ View Available Master Resources
```
GET /api/v1/mayors/resources-list
Authorization: Bearer {MAYOR_TOKEN}
```
**Expect:** All 16 master resources with details and your municipality's current quantities

---

### 2️⃣ View Current Municipality Inventory
```
GET /api/v1/mayors/resources
Authorization: Bearer {MAYOR_TOKEN}
```
**Expect:** Default seeded quantities for all resources

---

### 3️⃣ Get Specific Resource Details
```
GET /api/v1/mayors/resources/{GARBAGE_TRUCK_UUID}
Authorization: Bearer {MAYOR_TOKEN}
```
**Expect:** Detailed info on that specific resource (name, unit, cost, current quantity)

---

### 4️⃣ Update Resource Quantity
```
PATCH /api/v1/mayors/resources
Authorization: Bearer {MAYOR_TOKEN}
Content-Type: application/json

{
  "resource_id": "{GARBAGE_TRUCK_UUID}",
  "quantity_on_hand": 5,
  "notes": "Purchased 2 additional trucks",
  "is_available": true
}
```
**Expect:** Success response with updated quantities

---

### 5️⃣ Test Department Head Resource Request Validation

#### 5a. Try to request with invalid resource ID
```
POST /api/v1/dept-heads/resource-requests
Authorization: Bearer {DEPT_HEAD_TOKEN}
Content-Type: application/json

{
  "request_type": "resource",
  "resource_id": "invalid-id-12345",
  "requested_quantity": 2
}
```
**Expect:** `404 "Resource not found in system"`

---

#### 5b. Try to request unavailable resource
```
PATCH /api/v1/mayors/resources
Authorization: Bearer {MAYOR_TOKEN}

{
  "resource_id": "{BROOMS_UUID}",
  "quantity_on_hand": 0,
  "is_available": false
}

---

POST /api/v1/dept-heads/resource-requests
Authorization: Bearer {DEPT_HEAD_TOKEN}

{
  "request_type": "resource",
  "resource_id": "{BROOMS_UUID}",
  "requested_quantity": 10
}
```
**Expect:** `400 "Resource is currently unavailable"`

---

#### 5c. Try to request more than available
```
POST /api/v1/dept-heads/resource-requests
Authorization: Bearer {DEPT_HEAD_TOKEN}

{
  "request_type": "resource",
  "resource_id": "{BROOMS_UUID}",
  "requested_quantity": 200
}
```
(If we set quantity_on_hand to 50 in step 5b)

**Expect:** `400 "Insufficient quantity available. Available: 50, Requested: 200"`

---

#### 5d. Valid Resource Request
```
POST /api/v1/dept-heads/resource-requests
Authorization: Bearer {DEPT_HEAD_TOKEN}

{
  "request_type": "resource",
  "resource_id": "{BROOMS_UUID}",
  "requested_quantity": 20
}
```
**Expect:** `201 Created` with request_id and PENDING status

---

### 6️⃣ Test Maintenance Request
```
POST /api/v1/dept-heads/resource-requests
Authorization: Bearer {DEPT_HEAD_TOKEN}

{
  "request_type": "maintenance",
  "resource_id": "{GARBAGE_TRUCK_UUID}",
  "maintenance_description": "Engine oil change and filter replacement",
  "estimated_cost": 150
}
```
**Expect:** `201 Created` with maintenance request

---

## Resource UUIDs (after seeding)

You'll need to query the database or get them from the resources-list endpoint:

```sql
SELECT id, name FROM resources;
```

Common ones:
- Garbage Truck: Look for "Garbage Truck - 5 Tons"
- Brooms: Look for "Brooms"
- Diesel: Look for "Fuel (Diesel)"
- etc.

---

## Expected Behavior

✅ Mayors can set inventory levels  
✅ Mayors can enable/disable resources  
✅ Department heads can only request available resources  
✅ Quantity checks prevent over-allocation  
✅ Both resource and maintenance requests work  
✅ Proper error messages for invalid requests

---

## Troubleshooting

**Q: Migration fails?**  
A: Check database URL in seed_data.py, ensure postgres is running

**Q: No resources show up?**  
A: Run `python seed_data.py` after migrations

**Q: Department head can request any resource?**  
A: The validation checks `MunicipalityResourceInventory`, make sure seed ran

**Q: Can't find resource UUID?**  
A: Call `GET /api/v1/mayors/resources-list` and look in response
