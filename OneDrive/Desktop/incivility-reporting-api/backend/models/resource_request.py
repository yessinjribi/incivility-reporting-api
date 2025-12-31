from datetime import datetime
from database import db
from models.enums import ResourceRequestType, RequestStatus


class ResourceRequest(db.Model):
    """Requests from department heads (resources or maintenance)"""
    __tablename__ = "resource_requests"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    department_head_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    
    request_type = db.Column(db.Enum(ResourceRequestType), nullable=False)  # resource or maintenance
    
    # For RESOURCE requests
    resource_id = db.Column(db.String(36), db.ForeignKey('municipal_resources.id'), nullable=True)
    requested_quantity = db.Column(db.Integer, nullable=True)
    
    # For MAINTENANCE requests
    resource_id_maintenance = db.Column(db.String(36), db.ForeignKey('municipal_resources.id'), nullable=True)
    maintenance_description = db.Column(db.Text, nullable=True)
    estimated_cost = db.Column(db.Float, nullable=True)
    
    # General
    description = db.Column(db.Text, nullable=True)
    status = db.Column(db.Enum(RequestStatus), default=RequestStatus.PENDING, nullable=False)
    
    # Mayor approval
    approved_by = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=True)
    approval_notes = db.Column(db.Text, nullable=True)
    approved_at = db.Column(db.DateTime, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    department_head = db.relationship("MunicipalityOfficial", foreign_keys=[department_head_id])
    approver = db.relationship("MunicipalityOfficial", foreign_keys=[approved_by])
    resource = db.relationship("MunicipalResource", foreign_keys=[resource_id])
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id])
    
    def __repr__(self):
        return f"<ResourceRequest {self.request_type.value} status={self.status.value}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "request_type": self.request_type.value,
            "resource_id": self.resource_id,
            "requested_quantity": self.requested_quantity,
            "maintenance_description": self.maintenance_description,
            "estimated_cost": self.estimated_cost,
            "description": self.description,
            "status": self.status.value,
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "created_at": self.created_at.isoformat()
        }
