from datetime import datetime
from utils.time import to_isoutc
from database import db


class ResourceAllocation(db.Model):
    """Allocates resources to departments"""
    __tablename__ = "resource_allocations"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    resource_id = db.Column(db.String(36), db.ForeignKey('resources.id'), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    
    # Allocation details
    quantity_allocated = db.Column(db.Integer, nullable=False)
    allocation_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Status: active, returned, replaced
    is_active = db.Column(db.Boolean, default=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    resource = db.relationship("Resource", foreign_keys=[resource_id], backref="allocations")
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id], backref="resource_allocations")
    
    def __repr__(self):
        return f"<ResourceAllocation resource={self.resource_id} to municipality={self.municipality_id}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "resource_id": self.resource_id,
            "municipality_id": self.municipality_id,
            "quantity_allocated": self.quantity_allocated,
            "allocation_date": to_isoutc(self.allocation_date),
            "is_active": self.is_active
        }
