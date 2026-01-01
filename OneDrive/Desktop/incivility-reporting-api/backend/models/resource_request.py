from datetime import datetime
from database import db
from models.enums import ResourceRequestType, RequestStatus, DepartmentKey


class ResourceRequest(db.Model):
    """Requests from department heads (resources, maintenance, or budget)"""
    __tablename__ = "resource_requests"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    department_head_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    department_key = db.Column(db.Enum(DepartmentKey), nullable=False)
    
    request_type = db.Column(db.Enum(ResourceRequestType), nullable=False)  # resource, maintenance, or budget
    
    # For RESOURCE requests
    resource_id = db.Column(db.String(36), db.ForeignKey('resources.id'), nullable=True)
    requested_quantity = db.Column(db.Integer, nullable=True)
    
    # For MAINTENANCE requests
    resource_id_maintenance = db.Column(db.String(36), db.ForeignKey('resources.id'), nullable=True)
    maintenance_description = db.Column(db.Text, nullable=True)
    estimated_cost = db.Column(db.Float, nullable=True)
    
    # For BUDGET requests
    requested_budget_amount = db.Column(db.Float, nullable=True)
    budget_justification = db.Column(db.Text, nullable=True)
    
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
    resource = db.relationship("Resource", foreign_keys=[resource_id])
    resource_maintenance = db.relationship("Resource", foreign_keys=[resource_id_maintenance])
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id])
    
    def __repr__(self):
        return f"<ResourceRequest {self.request_type.value} status={self.status.value}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "department_key": self.department_key.value,
            "request_type": self.request_type.value,
            "resource_id": self.resource_id,
            "requested_quantity": self.requested_quantity,
            "maintenance_description": self.maintenance_description,
            "estimated_cost": self.estimated_cost,
            "requested_budget_amount": self.requested_budget_amount,
            "budget_justification": self.budget_justification,
            "description": self.description,
            "status": self.status.value,
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "created_at": self.created_at.isoformat(),
            "department_head": {
                "id": self.department_head.id,
                "name": self.department_head.full_name
            } if self.department_head else None
        }
