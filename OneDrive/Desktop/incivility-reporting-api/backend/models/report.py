from database import db
from models.enums import ReportStatus, ReportReporterType, PrivacyMode
import uuid
from datetime import datetime


class Report(db.Model):
    __tablename__ = "reports"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = db.Column(db.String(50), unique=True, nullable=False)
    title = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(500), nullable=False)
    municipality_id = db.Column(db.String(36), db.ForeignKey("municipalities.id"), nullable=False)
    category_id = db.Column(db.String(36), db.ForeignKey("categories.id"), nullable=False)
    status = db.Column(db.Enum(ReportStatus), nullable=False, default=ReportStatus.RECEIVED)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    reporter_type = db.Column(db.Enum(ReportReporterType), nullable=False)
    privacy_mode = db.Column(db.Enum(PrivacyMode), nullable=True)
    impact_score = db.Column(db.Float, nullable=False, default=1.0)
    manual_priority_boost = db.Column(db.Float, nullable=False, default=0.0)
    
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
    
    crowd_validations = db.Column(db.JSON, nullable=False, default=list)
    # Structure: [{"validator_citizen_id": "...", "proof_photo_url": "...", "comment": "...", "created_at": "..."}]
    
    status_history = db.Column(db.JSON, nullable=False, default=list)
    # Structure: [{"from_status": "...", "to_status": "...", "changed_by_official_id": "...", "role": "...", "notes": "...", "timestamp": "..."}]
    
    # Timestamps
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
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
    
    def add_photo(self, url, photo_type='report', storage_provider='local'):
        """Add a photo to the report"""
        if self.photos is None:
            self.photos = []
        photo = {
            "url": url,
            "type": photo_type,
            "storage_provider": storage_provider,
            "created_at": datetime.utcnow().isoformat()
        }
        self.photos.append(photo)
    
    def add_validation(self, validator_citizen_id, proof_photo_url, comment=None):
        """Add a crowd validation"""
        if self.crowd_validations is None:
            self.crowd_validations = []
        validation = {
            "validator_citizen_id": validator_citizen_id,
            "proof_photo_url": proof_photo_url,
            "comment": comment,
            "created_at": datetime.utcnow().isoformat()
        }
        self.crowd_validations.append(validation)
    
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
            "timestamp": datetime.utcnow().isoformat()
        }
        self.status_history.append(change)
    
    def __repr__(self):
        return f"<Report {self.case_id}>"