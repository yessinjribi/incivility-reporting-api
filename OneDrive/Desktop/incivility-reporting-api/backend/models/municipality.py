from database import db
import uuid
from datetime import datetime
from sqlalchemy import UniqueConstraint


class Municipality(db.Model):
    __tablename__ = "municipalities"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name_ar = db.Column(db.String(100), nullable=False)
    name_fr = db.Column(db.String(100), nullable=False)  # ✅ removed unique=True
    name_en = db.Column(db.String(100), nullable=False)

    governorate_ar = db.Column(db.String(100), nullable=False)
    governorate_fr = db.Column(db.String(100), nullable=False)
    governorate_en = db.Column(db.String(100), nullable=False)

    # Overall municipality budget (separate from department allocations)
    # Allow NULL to represent "unset" so code can fall back to summing department allocations
    overall_budget = db.Column(db.Float, nullable=True)
    
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    # ✅ Unique per governorate (so Ezzouhour can exist in multiple governorates)
    __table_args__ = (
        UniqueConstraint("governorate_fr", "name_fr", name="uq_municipalities_govfr_namefr"),
    )

    # Relationships
    reports = db.relationship(
        "Report",
        foreign_keys="Report.municipality_id",
        back_populates="municipality",
        lazy="dynamic"
    )

    citizens = db.relationship(
        "Citizen",
        back_populates="home_municipality",
        lazy="dynamic"
    )

    officials_home = db.relationship(
        "MunicipalityOfficial",
        foreign_keys="MunicipalityOfficial.home_municipality_id",
        back_populates="home_municipality",
        lazy="dynamic"
    )

    officials_work = db.relationship(
        "MunicipalityOfficial",
        foreign_keys="MunicipalityOfficial.work_municipality_id",
        back_populates="work_municipality",
        lazy="dynamic"
    )

    def get_name(self, locale='fr'):
        """Get municipality name in specified locale"""
        if locale == 'ar':
            return self.name_ar
        elif locale == 'en':
            return self.name_en
        return self.name_fr

    def get_governorate(self, locale='fr'):
        """Get governorate name in specified locale"""
        if locale == 'ar':
            return self.governorate_ar
        elif locale == 'en':
            return self.governorate_en
        return self.governorate_fr

    def __repr__(self):
        return f"<Municipality {self.name_fr}>"
