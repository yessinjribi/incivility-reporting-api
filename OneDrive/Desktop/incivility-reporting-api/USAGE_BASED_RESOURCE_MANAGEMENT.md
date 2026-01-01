# 🏗️ Usage-Based Resource Management System

## Overview
This document outlines the enhanced resource management system implemented for the Incivility Reporting API, featuring realistic usage-based costing for municipal resources.

## 🎯 Key Improvements

### Previous System Issues
- **Unrealistic Costing**: Allocated full asset value (141,750 TND for garbage truck) to single incidents
- **No Depreciation**: Assets treated as consumable items
- **Budget Distortion**: Department budgets inflated by full asset costs
- **Inventory Confusion**: No distinction between reusable and consumable resources

### New System Benefits
- **Usage-Based Costing**: Resources costed by hourly usage (1,623.88 TND/hour for garbage truck)
- **Asset Lifecycle**: Depreciable items tracked until fully depreciated
- **Realistic Budgets**: Department costs reflect actual resource usage
- **Inventory Management**: Clear distinction between assets and consumables

## 🏛️ Resource Classification

### Depreciable Resources (7 items)
Assets that depreciate over time and are costed by usage hours:

| Resource | Unit Cost | Estimated Lifetime | Hourly Rate | Usage Type |
|----------|-----------|-------------------|-------------|------------|
| Garbage Truck - 5 Tons | 141,750 TND | 17,520 hours (10 years) | 1,623.88 TND/hour | Heavy Vehicle |
| Water Truck | 100,800 TND | 17,520 hours (10 years) | 1,150.68 TND/hour | Heavy Vehicle |
| Shovels | 79 TND | 4,380 hours (5 years) | 18.04 TND/hour | Hand Tools |
| Brooms | 47 TND | 2,190 hours (2.5 years) | 21.46 TND/hour | Cleaning Tools |
| Wheelbarrows | 252 TND | 8,760 hours (10 years) | 28.77 TND/hour | Equipment |
| Safety Vests | 63 TND | 2,920 hours (4 years) | 21.58 TND/hour | PPE |
| Uniforms | 142 TND | 4,380 hours (5 years) | 32.42 TND/hour | Clothing |

### Consumable Resources (8 items)
Items that are consumed in use and charged at full cost:

| Resource | Unit Cost | Usage Pattern |
|----------|-----------|---------------|
| Fuel (Diesel) | 4.70 TND/liter | Consumed per incident |
| Detergent | 25 TND/liter | Consumed per cleaning |
| Disinfectant | 38 TND/liter | Consumed per sanitation |
| Trash Bags | 79 TND/pack | Consumed per collection |
| Engine Oil | 19 TND/liter | Consumed in maintenance |
| Protective Gloves | 25 TND/pair | Single-use items |
| Face Masks | 95 TND/box | Single-use items |
| Trash Cans/Bins | 473 TND/unit | Long-term placement |

## 💰 Cost Calculation Methods

### Depreciable Resources Formula
```
Usage Cost = (Unit Cost ÷ Estimated Lifetime Hours) × Usage Hours
```

**Example**: Garbage Truck for 3-hour incident
- Unit Cost: 141,750 TND
- Lifetime: 17,520 hours
- Usage: 3 hours
- **Cost**: (141,750 ÷ 17,520) × 3 = **4,871.64 TND**

### Consumable Resources Formula
```
Usage Cost = Unit Cost × Quantity Used
```

**Example**: Fuel for incident
- Unit Cost: 4.70 TND/liter
- Quantity: 30 liters
- **Cost**: 4.70 × 30 = **141 TND**

## 🗃️ Inventory Management

### Depreciable Item Lifecycle
1. **Purchase**: Added to inventory with full cost
2. **Allocation**: Reserved for incident, budget allocated for estimated usage
3. **Usage**: Actual hours tracked, usage cost calculated
4. **Completion**: Usage hours accumulated, item remains in inventory
5. **Depreciation**: Item removed when `usage_hours_accumulated >= estimated_lifetime_hours`

### Consumable Item Lifecycle
1. **Purchase**: Added to inventory with quantity
2. **Allocation**: Reserved quantity for incident, full cost budgeted
3. **Usage**: Quantity consumed, removed from inventory
4. **Completion**: Cost charged to incident budget

## 🏛️ Database Schema Changes

### Resource Model Enhancements
```python
class Resource(db.Model):
    # Existing fields
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    unit_cost = db.Column(db.Float, nullable=False)
    
    # New depreciation fields
    is_depreciable = db.Column(db.Boolean, default=False)
    usage_hours_accumulated = db.Column(db.Float, default=0.0)
    estimated_lifetime_hours = db.Column(db.Float, nullable=True)
    
    def calculate_hourly_cost(self):
        if self.is_depreciable and self.estimated_lifetime_hours:
            return self.unit_cost / self.estimated_lifetime_hours
        return self.unit_cost
    
    def calculate_usage_cost(self, hours_used):
        if self.is_depreciable:
            return self.calculate_hourly_cost() * hours_used
        return self.unit_cost
    
    def is_fully_depreciated(self):
        if not self.is_depreciable:
            return False
        return (self.usage_hours_accumulated >= self.estimated_lifetime_hours 
                if self.estimated_lifetime_hours else False)
```

## 📊 Budget Impact Analysis

### Before: Full Asset Allocation
```
Incident Cost Calculation:
- Garbage Truck: 141,750 TND (full cost)
- Support Equipment: 2,783 TND
- Total: 144,533 TND per incident
```

### After: Usage-Based Allocation
```
Incident Cost Calculation:
- Garbage Truck (3 hours): 4,871.64 TND (usage cost)
- Support Equipment (3 hours): 198.99 TND (usage cost)
- Consumables: 2,106 TND (actual consumption)
- Total: 7,176.63 TND per incident
```

**Cost Reduction**: 95% more realistic costing (144,533 → 7,176 TND)

## 🔧 Implementation Benefits

### Municipal Operations
- **Realistic Budgeting**: Departments can budget based on actual usage patterns
- **Asset Utilization**: Track real asset efficiency and lifecycle costs
- **Cost Control**: Better understanding of per-incident costs
- **Resource Planning**: Data-driven decisions on asset purchases

### Financial Management
- **Accurate Reporting**: True cost of municipal services
- **Budget Allocation**: Fair distribution based on actual consumption
- **Depreciation Tracking**: Proper asset lifecycle management
- **Cost Analysis**: Detailed breakdown of operational expenses

### System Integration
- **API Consistency**: All endpoints use unified cost calculation
- **Database Integrity**: Clean separation of assets vs consumables
- **Audit Trail**: Complete tracking of resource usage and costs
- **Scalability**: Easy addition of new resource types

## 🧪 Testing Scenarios

### Resource Allocation Testing
```json
{
  "incident_id": "RPT-2026-0002-IDM",
  "resources": [
    {
      "resource_id": 1,
      "quantity": 1,
      "estimated_hours": 3
    }
  ]
}
```

### Expected Cost Calculation
- Garbage Truck (3 hours): 4,871.64 TND
- Budget allocated to incident
- Department budget reduced by usage cost
- Asset remains in inventory with updated usage hours

## 📈 Performance Metrics

### Resource Efficiency Tracking
- **Asset Utilization**: Hours used vs. available hours
- **Cost per Hour**: Actual vs. estimated hourly costs
- **Depreciation Rate**: Actual vs. planned asset lifecycle
- **Budget Accuracy**: Projected vs. actual incident costs

### System Monitoring
- **Database Performance**: Optimized queries for usage calculations
- **API Response Times**: Fast cost calculation algorithms
- **Memory Usage**: Efficient tracking of asset states
- **Data Integrity**: Consistent resource and budget states

## 🚀 Future Enhancements

### Potential Improvements
1. **Dynamic Pricing**: Adjust hourly rates based on maintenance costs
2. **Seasonal Adjustment**: Variable costs for weather-dependent usage
3. **Performance Metrics**: Track asset efficiency and maintenance needs
4. **Predictive Analytics**: Forecast asset replacement needs
5. **Cost Optimization**: Recommend optimal resource allocation strategies

### Integration Opportunities
1. **Maintenance System**: Link with preventive maintenance schedules
2. **Fleet Management**: Real-time vehicle tracking and usage
3. **Budget Planning**: Multi-year capital expenditure planning
4. **Performance Dashboards**: Real-time cost and efficiency metrics

---

*This system provides a foundation for realistic municipal resource management, enabling accurate cost tracking and efficient budget allocation based on actual usage patterns.*