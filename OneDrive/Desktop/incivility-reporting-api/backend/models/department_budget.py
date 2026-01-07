from datetime import datetime
from database import db


class DepartmentBudget(db.Model):
    """Budget allocation and tracking per department"""
    __tablename__ = "department_budgets"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    department_head_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=False)
    
    fiscal_year = db.Column(db.Integer, nullable=False)  # e.g., 2025
    
    # Budget allocation
    allocated_budget = db.Column(db.Float, nullable=False, default=0.0)  # Total allocated by mayor
    spent_budget = db.Column(db.Float, default=0.0)  # Cumulative spending
    
    # Quarterly breakdown (for tracking)
    q1_allocated = db.Column(db.Float, default=0.0)
    q1_spent = db.Column(db.Float, default=0.0)
    q2_allocated = db.Column(db.Float, default=0.0)
    q2_spent = db.Column(db.Float, default=0.0)
    q3_allocated = db.Column(db.Float, default=0.0)
    q3_spent = db.Column(db.Float, default=0.0)
    q4_allocated = db.Column(db.Float, default=0.0)
    q4_spent = db.Column(db.Float, default=0.0)
    
    # Alerts & Status
    is_active = db.Column(db.Boolean, default=True)
    notes = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    municipality = db.relationship("Municipality", foreign_keys=[municipality_id])
    department_head = db.relationship("MunicipalityOfficial", foreign_keys=[department_head_id])
    
    def __repr__(self):
        return f"<DepartmentBudget FY{self.fiscal_year} allocated={self.allocated_budget}>"
    
    @property
    def remaining_budget(self):
        return self.allocated_budget - self.spent_budget
    
    @property
    def budget_usage_percentage(self):
        if self.allocated_budget == 0:
            return 0
        return (self.spent_budget / self.allocated_budget) * 100
    
    @property
    def is_over_budget(self):
        return self.spent_budget > self.allocated_budget
    
    def get_budget_alert_level(self):
        """Returns alert level: 'normal', 'warning', 'critical', 'over_budget'"""
        usage = self.budget_usage_percentage
        if usage >= 100:
            return "over_budget"
        elif usage >= 90:
            return "critical"
        elif usage >= 75:
            return "warning"
        return "normal"
    
    def to_dict(self):
        return {
            "id": self.id,
            "fiscal_year": self.fiscal_year,
            "allocated_budget": self.allocated_budget,
            "spent_budget": self.spent_budget,
            "remaining_budget": self.remaining_budget,
            "budget_usage_percentage": round(self.budget_usage_percentage, 2),
            "alert_level": self.get_budget_alert_level(),
            "is_active": self.is_active,
            "quarterly": {
                "q1": {"allocated": self.q1_allocated, "spent": self.q1_spent},
                "q2": {"allocated": self.q2_allocated, "spent": self.q2_spent},
                "q3": {"allocated": self.q3_allocated, "spent": self.q3_spent},
                "q4": {"allocated": self.q4_allocated, "spent": self.q4_spent}
            }
        }
