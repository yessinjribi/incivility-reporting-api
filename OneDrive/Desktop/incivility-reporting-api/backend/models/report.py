from database import db
from models.enums import ReportStatus, ReportReporterType
from datetime import datetime
import uuid
from sqlalchemy.orm.attributes import flag_modified
from utils.time import to_isoutc


class Report(db.Model):
    __tablename__ = "reports"
    
    case_id = db.Column(db.String(50), primary_key=True, nullable=False)
    title = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(500), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey("municipalities.id"), nullable=False)
    category_id = db.Column(db.String(36), db.ForeignKey("categories.id"), nullable=False)
    status = db.Column(db.Enum(ReportStatus), nullable=False, default=ReportStatus.RECEIVED)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    reporter_type = db.Column(db.Enum(ReportReporterType), nullable=False)
    manual_priority_boost = db.Column(db.Float, nullable=False, default=0.0)
    severity = db.Column(db.Integer, nullable=False, default=3)
    priority_score = db.Column(db.Float, nullable=False, default=0.0)
    
    # Reporter relationships
    reporter_citizen_id = db.Column(db.String(36), db.ForeignKey("citizens.id"), nullable=True)
    reporter_official_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id"), nullable=True)
    
    # Assignment relationships
    assigned_to_official_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id"), nullable=True)
    assigned_by_official_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id"), nullable=True)
    resolved_by_official_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id"), nullable=True)
    
    # JSON columns for complex data
    photos = db.Column(db.JSON, nullable=False, default=list)
    # Structure: [{"url": "...", "type": "report|completion", "storage_provider": "...", "created_at": "..."}]
    
    citizen_confirmations = db.Column(
        "crowd_validations",
        db.JSON,
        nullable=False,
        default=list
    )
    # Structure: [{"action_id": "...", "validator_citizen_id": "...", "validator_full_name": "...", "proof_photos": [{"url": "...", "type": "..."}], "comment": "...", "description": "...", "previous_priority": 1.2, "new_priority": 2.3, "created_at": "..."}]
    
    status_history = db.Column(db.JSON, nullable=False, default=list)
    # Structure: [{"from_status": "...", "to_status": "...", "changed_by_official_id": "...", "role": "...", "notes": "...", "timestamp": "..."}]

    # Resolution submissions: historical worker submissions including photos and comments
    resolution_submissions = db.Column(db.JSON, nullable=False, default=list)
    # Structure: [{"worker_id": "...", "worker_name": "...", "comment": "...", "photos": [{...}], "created_at": "..."}]
    
    # Timestamps
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    assigned_at = db.Column(db.DateTime, nullable=True)
    resolved_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    municipality = db.relationship(
        "Municipality",
        back_populates="reports"
    )
    
    category = db.relationship(
        "Category",
        back_populates="reports"
    )
    
    reporter_citizen = db.relationship(
        "Citizen",
        foreign_keys=[reporter_citizen_id],
        back_populates="reports"
    )
    
    reporter_official = db.relationship(
        "MunicipalityOfficial",
        foreign_keys=[reporter_official_id],
        back_populates="reports_as_reporter"
    )
    
    assigned_to_official = db.relationship(
        "MunicipalityOfficial",
        foreign_keys=[assigned_to_official_id],
        back_populates="reports_assigned_to"
    )
    
    assigned_by_official = db.relationship(
        "MunicipalityOfficial",
        foreign_keys=[assigned_by_official_id],
        back_populates="reports_assigned_by"
    )
    
    resolved_by_official = db.relationship(
        "MunicipalityOfficial",
        foreign_keys=[resolved_by_official_id],
        back_populates="reports_resolved"
    )
    
    # Many-to-many relationship with workers
    assigned_workers = db.relationship(
        "ReportWorker",
        back_populates="report",
        cascade="all, delete-orphan"
    )
    
    def add_photo(self, url, photo_type='report', storage_provider='local'):
        """Add a photo to the report"""
        if self.photos is None:
            self.photos = []
        photo = {
            "url": url,
            "type": photo_type,
            "storage_provider": storage_provider,
            "created_at": to_isoutc(datetime.utcnow())
        }
        self.photos.append(photo)
        flag_modified(self, "photos")
    
    def add_citizen_confirmation(self, validator_citizen_id, validator_full_name, proof_photos, comment=None, description=None, previous_priority=None, new_priority=None):
        """Record a citizen confirmation of the report"""
        # Prevent self-validation: citizens cannot validate their own reports
        if self.reporter_citizen_id == validator_citizen_id:
            raise ValueError("Citizens cannot validate their own reports")
        
        if self.citizen_confirmations is None:
            self.citizen_confirmations = []
        confirmation = {
            "action_id": str(uuid.uuid4()),
            "validator_citizen_id": validator_citizen_id,
            "validator_full_name": validator_full_name,
            "proof_photos": proof_photos,
            "comment": comment,
            "description": description,
            "previous_priority": previous_priority,
            "new_priority": new_priority,
            "created_at": to_isoutc(datetime.utcnow())
        }
        self.citizen_confirmations.append(confirmation)
        flag_modified(self, "citizen_confirmations")

    def add_status_change(self, from_status, to_status, changed_by_official_id, role, notes=None):
        """Add a status change to history"""
        if self.status_history is None:
            self.status_history = []
        change = {
            "from_status": from_status,
            "to_status": to_status,
            "changed_by_official_id": changed_by_official_id,
            "role": role,
            "notes": notes,
            "timestamp": to_isoutc(datetime.utcnow())
        }
        self.status_history.append(change)
        flag_modified(self, "status_history")

    def add_resolution_submission(self, worker_id, worker_name, comment=None, photos=None):
        """Record a worker resolution submission on the report."""
        if self.resolution_submissions is None:
            self.resolution_submissions = []
        submission = {
            "worker_id": worker_id,
            "worker_name": worker_name,
            "comment": comment,
            "photos": photos or [],
            "created_at": to_isoutc(datetime.utcnow())
        }
        self.resolution_submissions.append(submission)
        flag_modified(self, "resolution_submissions")
    
    def __repr__(self):
        return f"<Report {self.case_id}>"