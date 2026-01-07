from database import db
from datetime import datetime


class ReportWorker(db.Model):
    """Junction table for many-to-many relationship between reports and workers"""
    __tablename__ = "report_workers"
    
    id = db.Column(db.String(36), primary_key=True, nullable=False)
    case_id = db.Column(db.String(50), db.ForeignKey("reports.case_id", ondelete="CASCADE"), nullable=False)
    worker_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id", ondelete="CASCADE"), nullable=False)
    assigned_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    assigned_by_id = db.Column(db.String(36), db.ForeignKey("municipality_officials.id"), nullable=True)
    
    # Relationships
    report = db.relationship("Report", back_populates="assigned_workers")
    worker = db.relationship("MunicipalityOfficial", foreign_keys=[worker_id], back_populates="assigned_reports")
    assigned_by = db.relationship("MunicipalityOfficial", foreign_keys=[assigned_by_id])
    
    __table_args__ = (
        db.UniqueConstraint('case_id', 'worker_id', name='uq_report_worker'),
    )
    
    def __repr__(self):
        return f"<ReportWorker case_id={self.case_id} worker_id={self.worker_id}>"
