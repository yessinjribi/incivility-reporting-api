from database import db
from models.enums import DepartmentKey, OfficialRole
import uuid
from datetime import datetime
from sqlalchemy import Integer, DateTime


class MunicipalityOfficial(db.Model):
    __tablename__ = "municipality_officials"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=True)
    full_name = db.Column(db.String(100), nullable=False)
    home_municipality_id = db.Column(db.String(36), db.ForeignKey("municipalities.id"), nullable=True)
    work_municipality_id = db.Column(db.String(36), db.ForeignKey("municipalities.id"), nullable=False)
    department_key = db.Column(db.Enum(DepartmentKey), nullable=True)
    role = db.Column(db.Enum(OfficialRole), nullable=False)
    
    # Email verification fields
    email_verification_token = db.Column(db.String(255), nullable=True, unique=True)
    email_verification_code = db.Column(db.String(32), nullable=True)
    verification_expires_at = db.Column(DateTime, nullable=True)
    verification_resend_count = db.Column(Integer, nullable=True, default=0)
    verification_sent_at = db.Column(db.DateTime, nullable=True)
    
    # Invite fields (merged from OfficialInvite table)
    invite_token_hash = db.Column(db.String(255), nullable=True, unique=True)
    invite_expires_at = db.Column(db.DateTime, nullable=True)
    invite_consumed = db.Column(db.Boolean, nullable=False, default=False)
    
    verified = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    
    # Relationships
    home_municipality = db.relationship(
        "Municipality",
        foreign_keys=[home_municipality_id],
        back_populates="officials_home"
    )
    
    work_municipality = db.relationship(
        "Municipality",
        foreign_keys=[work_municipality_id],
        back_populates="officials_work"
    )
    
    reports_as_reporter = db.relationship(
        "Report",
        foreign_keys="Report.reporter_official_id",
        back_populates="reporter_official",
        lazy="dynamic"
    )
    
    reports_assigned_to = db.relationship(
        "Report",
        foreign_keys="Report.assigned_to_official_id",
        back_populates="assigned_to_official",
        lazy="dynamic"
    )
    
    reports_assigned_by = db.relationship(
        "Report",
        foreign_keys="Report.assigned_by_official_id",
        back_populates="assigned_by_official",
        lazy="dynamic"
    )
    
    reports_resolved = db.relationship(
        "Report",
        foreign_keys="Report.resolved_by_official_id",
        back_populates="resolved_by_official",
        lazy="dynamic"
    )
    
    # Many-to-many relationship with reports through report_workers
    assigned_reports = db.relationship(
        "ReportWorker",
        foreign_keys="ReportWorker.worker_id",
        back_populates="worker",
        cascade="all, delete-orphan"
    )
    
    def __repr__(self):
        return f"<MunicipalityOfficial {self.email} - {self.role.value}>"