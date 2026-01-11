from datetime import datetime
from utils.time import to_isoutc
from database import db


class IncidentResourceUsage(db.Model):
    """Tracks resources used for each incident"""
    __tablename__ = "incident_resource_usages"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    report_id = db.Column(db.String(50), db.ForeignKey('reports.case_id'), nullable=False)
    resource_id = db.Column(db.String(36), db.ForeignKey('resources.id'), nullable=False)
    allocated_by_official_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=True)
    
    # Usage details
    quantity_used = db.Column(db.Integer, nullable=False)
    unit = db.Column(db.String(50), default="unit")
    cost = db.Column(db.Float, nullable=True)  # unit_cost * quantity_used
    
    # Additional info
    usage_date = db.Column(db.DateTime, default=datetime.utcnow)
    notes = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    report = db.relationship("Report", foreign_keys=[report_id], backref="resource_usages")
    resource = db.relationship("Resource", foreign_keys=[resource_id], backref="usage_history")
    allocated_by = db.relationship("MunicipalityOfficial", foreign_keys=[allocated_by_official_id])
    
    def __repr__(self):
        return f"<IncidentResourceUsage report={self.report_id} resource={self.resource_id}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "report_id": self.report_id,
            "resource_id": self.resource_id,
            "quantity_used": self.quantity_used,
            "unit": self.unit,
            "cost": self.cost,
            "usage_date": to_isoutc(self.usage_date),
            "notes": self.notes,
            "allocated_by": self.allocated_by.full_name if self.allocated_by else None
        }
