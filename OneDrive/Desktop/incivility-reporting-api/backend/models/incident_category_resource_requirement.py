from database import db
from datetime import datetime


class IncidentCategoryResourceRequirement(db.Model):
    """Maps incident categories to their default resource requirements
    
    This table defines which resources (trucks, equipment, consumables) are 
    typically needed for each type of incident, with default quantities.
    """
    __tablename__ = "incident_category_resource_requirements"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    
    # Foreign keys
    category_id = db.Column(db.String(36), db.ForeignKey("categories.id"), nullable=False)
    resource_id = db.Column(db.String(36), db.ForeignKey("resources.id"), nullable=False)
    
    # Resource requirement details
    default_quantity = db.Column(db.Float, nullable=False, default=1.0)
    is_required = db.Column(db.Boolean, nullable=False, default=True)
    notes = db.Column(db.String(255), nullable=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    category = db.relationship("Category", backref="resource_requirements")
    resource = db.relationship("Resource", backref="category_requirements")
    
    def __repr__(self):
        return f"<IncidentCategoryResourceRequirement {self.category_id} -> {self.resource_id}: {self.default_quantity}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "category_id": self.category_id,
            "resource_id": self.resource_id,
            "resource_name": self.resource.name if self.resource else None,
            "resource_name_fr": self.resource.name_fr if self.resource else None,
            "default_quantity": self.default_quantity,
            "is_required": self.is_required,
            "unit": self.resource.unit if self.resource else None,
            "notes": self.notes
        }
