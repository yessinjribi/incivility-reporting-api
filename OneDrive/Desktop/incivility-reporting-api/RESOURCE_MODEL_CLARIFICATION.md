# Resource Model Redesign - Clarification Questions

## Context
You mentioned that resources should be:
- The **same for all municipalities** (master list)
- Each municipality has a **certain amount of each resource** (or none at all)
- **Mayor can set the level** of resources in their municipality

## Questions to Clarify Design

### 1. Master Resource List
Should we have a central table of all possible resources?
- Example: "Garbage Truck", "Salt", "Uniforms", "Gloves", "Brooms"
- These are created **once by system** and used across **all municipalities**
- All municipalities can potentially use any resource type?

### 2. Municipality Inventory Structure
How should municipalities track their resources?

**Option A: Keep current structure**
```
MunicipalResource (existing)
├── id
├── municipality_id (FK)
├── name
├── resource_type
├── quantity (mayor sets this)
└── ...
```

**Option B: Two-table approach**
```
Resource (master list - system wide)
├── id
├── name
├── description
├── resource_type
└── ...

MunicipalityResourceInventory
├── id
├── municipality_id (FK)
├── resource_id (FK)
├── quantity_on_hand (mayor sets this)
├── is_available (boolean)
└── ...
```

### 3. Resource Creation Responsibility
- **System Admin** creates the master list once?
- Or **Mayor** can create/add new resource types?
- Or **Both** (pre-seeded types + custom additions)?

### 4. Mayor Control Scope
When mayor "sets the level of resources", can they:
- **Only change quantities** of existing resources?
- **Enable/disable** resources (add to or remove from inventory)?
- **Create new resource types** specific to their municipality?

### 5. Seed Data
For testing/initial setup, should we have:
- Pre-seeded master resources (10-20 common types)?
- Pre-assign some to test municipalities?
- Example: Every municipality auto-has "Garbage Truck", "Equipment", "Consumables"?

---

## My Recommendation (pending your clarification)

I suggest **Option B** with:
- **Master `Resource` table**: System-wide resource catalog (created once, used by all)
- **`MunicipalityResourceInventory` table**: Track what each municipality has/quantity
- **Mayor endpoint**: `/api/v1/mayors/resources/{resource_id}` to set quantity
- **Seed data**: 15-20 common resources pre-loaded for all municipalities

This way:
✅ Resources are truly shared across municipalities  
✅ Mayors can control inventory levels  
✅ Clear separation of concerns (what exists vs what we have)  
✅ Easy to add new resource types globally  
✅ Department heads can only request resources their municipality owns

---

**Please clarify these points so I can implement the exact model you need.**
