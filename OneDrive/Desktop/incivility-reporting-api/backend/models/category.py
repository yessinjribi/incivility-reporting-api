from database import db
from models.enums import DepartmentKey
import uuid
from datetime import datetime


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    key = db.Column(db.String(80), unique=True, nullable=False)

    department_key = db.Column(db.Enum(DepartmentKey), nullable=False)
    severity_default = db.Column(db.Integer, nullable=False, default=1)
    standard_resolution_cost = db.Column(db.Float, nullable=False, default=0.0)

    name_ar = db.Column(db.String(150), nullable=False)
    name_fr = db.Column(db.String(150), nullable=False)
    name_en = db.Column(db.String(150), nullable=False)

    description_ar = db.Column(db.String(500), nullable=True)
    description_fr = db.Column(db.String(500), nullable=True)
    description_en = db.Column(db.String(500), nullable=True)

    active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    reports = db.relationship("Report", back_populates="category", lazy="dynamic")

    def get_name(self, locale="fr"):
        return self.name_ar if locale == "ar" else self.name_en if locale == "en" else self.name_fr

    def get_description(self, locale="fr"):
        return self.description_ar if locale == "ar" else self.description_en if locale == "en" else self.description_fr

    def __repr__(self):
        return f"<Category {self.key}>"
