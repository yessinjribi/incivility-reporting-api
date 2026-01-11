from datetime import datetime
from utils.time import to_isoutc
from database import db


class DepartmentBudgetTransaction(db.Model):
    """Log of increments/decrements applied to a DepartmentBudget by mayors or system actions."""
    __tablename__ = 'department_budget_transactions'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    department_budget_id = db.Column(db.String(36), db.ForeignKey('department_budgets.id'), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)  # positive for allocation, negative for de-allocation
    note = db.Column(db.Text, nullable=True)
    created_by_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # relationships (lazy load only when needed)
    department_budget = db.relationship('DepartmentBudget', foreign_keys=[department_budget_id])
    municipality = db.relationship('Municipality', foreign_keys=[municipality_id])
    created_by = db.relationship('MunicipalityOfficial', foreign_keys=[created_by_id])

    def to_dict(self):
        return {
            'id': self.id,
            'department_budget_id': self.department_budget_id,
            'municipality_id': self.municipality_id,
            'amount': self.amount,
            'note': self.note,
            'created_by': self.created_by.full_name if self.created_by else None,
            'created_at': (to_isoutc(self.created_at) if self.created_at else None)
        }
