from datetime import datetime
from database import db


class IncidentResourceUsage(db.Model):
    """Tracks resources used for each incident"""
    __tablename__ = "incident_resource_usages"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    case_id = db.Column(db.String(50), db.ForeignKey('reports.case_id'), nullable=False)
    resource_id = db.Column(db.String(36), db.ForeignKey('municipal_resources.id'), nullable=False)
    
    # Usage details
    quantity_used = db.Column(db.Integer, nullable=False)
    unit = db.Column(db.String(50), default="unit")
    cost = db.Column(db.Float, nullable=True)  # unit_cost * quantity_used
    
    # Additional info
    usage_date = db.Column(db.DateTime, default=datetime.utcnow)
    notes = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    report = db.relationship("Report", backref="resource_usages")
    resource = db.relationship("MunicipalResource", backref="usage_history")
    
    def __repr__(self):
        return f"<IncidentResourceUsage case={self.case_id} resource={self.resource_id}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "case_id": self.case_id,
            "resource_id": self.resource_id,
            "quantity_used": self.quantity_used,
            "unit": self.unit,
            "cost": self.cost,
            "usage_date": self.usage_date.isoformat(),
            "notes": self.notes
        }
