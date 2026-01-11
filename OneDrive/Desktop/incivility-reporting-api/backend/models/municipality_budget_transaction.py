from datetime import datetime
from utils.time import to_isoutc
from database import db


class MunicipalityBudgetTransaction(db.Model):
    """Log of increments/decrements applied to Municipality.overall_budget."""
    __tablename__ = 'municipality_budget_transactions'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    municipality_id = db.Column(db.String(36), db.ForeignKey('municipalities.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    note = db.Column(db.Text, nullable=True)
    created_by_id = db.Column(db.String(36), db.ForeignKey('municipality_officials.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    municipality = db.relationship('Municipality', foreign_keys=[municipality_id])
    created_by = db.relationship('MunicipalityOfficial', foreign_keys=[created_by_id])

    def to_dict(self):
        return {
            'id': self.id,
            'municipality_id': self.municipality_id,
            'amount': self.amount,
            'note': self.note,
            'created_by': self.created_by.full_name if self.created_by else None,
            'created_at': (to_isoutc(self.created_at) if self.created_at else None)
        }
