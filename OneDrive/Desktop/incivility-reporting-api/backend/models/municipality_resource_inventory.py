from datetime import datetime
from database import db
import uuid


class MunicipalityResourceInventory(db.Model):
    """Track resource inventory for each municipality (what they own and quantities)"""
    __tablename__ = "municipality_resource_inventories"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    resource_id = db.Column(db.String(36), db.ForeignKey('resources.id'), nullable=False)
    
    # Quantity tracking
    quantity_on_hand = db.Column(db.Integer, default=0, nullable=False)  # Current amount
    quantity_allocated = db.Column(db.Integer, default=0)  # Reserved for specific use
    quantity_available = db.Column(db.Integer, default=0)  # quantity_on_hand - quantity_allocated
    
    # Vehicle-specific tracking (if resource is a vehicle)
    total_mileage = db.Column(db.Integer, default=0)  # Total km driven (for vehicles)
    last_maintenance_date = db.Column(db.DateTime, nullable=True)
    next_maintenance_due_km = db.Column(db.Integer, nullable=True)
    
    # Status
    is_available = db.Column(db.Boolean, default=True)  # Mayor can enable/disable resource
    notes = db.Column(db.Text, nullable=True)  # e.g., "Under repair", "High priority"
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_updated_by = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=True)
    
    # Relationships
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id])
    updater = db.relationship("MunicipalityOfficial", foreign_keys=[last_updated_by])
    
    __table_args__ = (
        db.UniqueConstraint('municipality_id', 'resource_id', name='uq_municipality_resource'),
    )
    
    def __repr__(self):
        return f"<MunicipalityResourceInventory {self.resource_id} x{self.quantity_on_hand}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "resource_id": self.resource_id,
            "resource_name": self.resource.name if self.resource else "Unknown",
            "resource_type": self.resource.resource_type.value if self.resource else None,
            "unit": self.resource.unit if self.resource else None,
            "quantity_on_hand": self.quantity_on_hand,
            "quantity_allocated": self.quantity_allocated,
            "quantity_available": self.quantity_available,
            "is_available": self.is_available,
            "notes": self.notes
        }
