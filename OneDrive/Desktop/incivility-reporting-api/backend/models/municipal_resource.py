from datetime import datetime
from utils.time import to_isoutc
from database import db
from models.enums import ResourceType


class MunicipalResource(db.Model):
    """All resources: vehicles, equipment, consumables"""
    __tablename__ = "municipal_resources"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.String(255), nullable=True)
    resource_type = db.Column(db.Enum(ResourceType), nullable=False)  # vehicle, equipment, consumable
    
    # Quantity & Unit
    quantity = db.Column(db.Integer, default=1, nullable=False)
    unit = db.Column(db.String(50), default="unit")  # unit, liter, kg, etc.
    unit_cost = db.Column(db.Float, nullable=False)  # Cost per unit
    
    # Vehicle-specific fields (for garbage trucks)
    registration_number = db.Column(db.String(50), nullable=True)
    vehicle_model = db.Column(db.String(120), nullable=True)
    purchase_date = db.Column(db.Date, nullable=True)
    mileage = db.Column(db.Integer, default=0)  # Current mileage in km
    
    # Depreciation (for vehicles & equipment)
    depreciation_rate = db.Column(db.Float, default=0.15)  # 15% annually for vehicles, 10% for equipment
    current_value = db.Column(db.Float, nullable=True)  # Calculated: unit_cost * (1 - depreciation_rate * years)
    
    # Status
    is_active = db.Column(db.Boolean, default=True)
    last_maintenance_date = db.Column(db.DateTime, nullable=True)
    next_maintenance_due = db.Column(db.DateTime, nullable=True)
    maintenance_interval_km = db.Column(db.Integer, default=10000)  # For vehicles
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id])
    
    def __repr__(self):
        return f"<MunicipalResource {self.name}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "resource_type": self.resource_type.value,
            "quantity": self.quantity,
            "unit": self.unit,
            "unit_cost": self.unit_cost,
            "registration_number": self.registration_number,
            "vehicle_model": self.vehicle_model,
            "purchase_date": self.purchase_date.isoformat() if self.purchase_date else None,
            "mileage": self.mileage,
            "current_value": self.current_value,
            "is_active": self.is_active,
            "last_maintenance_date": (to_isoutc(self.last_maintenance_date) if self.last_maintenance_date else None),
            "next_maintenance_due": (to_isoutc(self.next_maintenance_due) if self.next_maintenance_due else None)
        }
