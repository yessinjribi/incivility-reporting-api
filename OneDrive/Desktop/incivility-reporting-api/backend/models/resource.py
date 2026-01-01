from datetime import datetime
from database import db
from models.enums import ResourceType
import uuid


class Resource(db.Model):
    """Master list of resources available system-wide for all municipalities"""
    __tablename__ = "resources"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(120), nullable=False, unique=True)
    name_fr = db.Column(db.String(120), nullable=True)
    description = db.Column(db.Text, nullable=True)
    description_fr = db.Column(db.Text, nullable=True)
    resource_type = db.Column(db.String(50), nullable=False)  # stored as string, validated as ResourceType
    unit = db.Column(db.String(50), default="unit")  # unit, liter, kg, tons, etc.
    
    # Cost information
    unit_cost = db.Column(db.Float, nullable=False)  # Cost per unit
    depreciation_rate = db.Column(db.Float, default=0.15)  # Annual depreciation rate
    
    # Resource type classification
    is_depreciable = db.Column(db.Boolean, default=False)  # True for reusable items, False for consumables
    
    # Usage tracking for depreciable items
    usage_hours_accumulated = db.Column(db.Float, default=0.0)  # Total hours used
    estimated_lifetime_hours = db.Column(db.Float, default=8760.0)  # Default: 1 year (8760 hours)
    
    # Vehicle-specific info (if applicable)
    is_vehicle = db.Column(db.Boolean, default=False)
    vehicle_capacity = db.Column(db.String(100), nullable=True)  # e.g., "5 tons", "3000 liters"
    maintenance_interval_km = db.Column(db.Integer, nullable=True)  # e.g., 10000 km
    
    # Status
    is_active = db.Column(db.Boolean, default=True)
    
    # Metadata
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    municipality_inventories = db.relationship("MunicipalityResourceInventory", backref="resource", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Resource {self.name}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "name_fr": self.name_fr,
            "description": self.description,
            "resource_type": self.resource_type,
            "unit": self.unit,
            "unit_cost": self.unit_cost,
            "is_depreciable": self.is_depreciable,
            "depreciation_rate": self.depreciation_rate,
            "usage_hours_accumulated": self.usage_hours_accumulated,
            "estimated_lifetime_hours": self.estimated_lifetime_hours,
            "is_vehicle": self.is_vehicle,
            "vehicle_capacity": self.vehicle_capacity
        }
    
    def calculate_hourly_cost(self):
        """Calculate cost per hour of usage for depreciable items"""
        if not self.is_depreciable:
            return self.unit_cost  # Full cost for consumables
        
        # For depreciable items: (unit_cost * depreciation_rate) / hours_per_year
        annual_depreciation = self.unit_cost * self.depreciation_rate
        return annual_depreciation / 8760  # 8760 hours in a year
    
    def calculate_usage_cost(self, hours_used):
        """Calculate cost for specific hours of usage"""
        if not self.is_depreciable:
            return self.unit_cost  # Full cost for consumables
        
        return self.calculate_hourly_cost() * hours_used
    
    def is_fully_depreciated(self):
        """Check if resource has reached its lifetime usage limit"""
        if not self.is_depreciable:
            return False
        
        return self.usage_hours_accumulated >= self.estimated_lifetime_hours
