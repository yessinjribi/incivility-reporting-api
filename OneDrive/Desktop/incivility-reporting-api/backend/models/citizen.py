from database import db
import uuid
from datetime import datetime

class Citizen(db.Model):
    __tablename__ = "citizens"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    home_municipality_id = db.Column(db.String(36), db.ForeignKey("municipalities.id"), nullable=False)
    verified = db.Column(db.Boolean, nullable=False, default=False)
    email_verification_token = db.Column(db.String(64), unique=True, nullable=True)
    email_verification_code = db.Column(db.String(6), nullable=True)
    verification_expires_at = db.Column(db.DateTime, nullable=True)
    verification_resend_count = db.Column(db.Integer, nullable=False, default=0)
    verification_sent_at = db.Column(db.DateTime, nullable=True)
    preferred_language = db.Column(db.String(5), nullable=False, default="fr")
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    # Relationships
    home_municipality = db.relationship("Municipality", back_populates="citizens")

    reports = db.relationship(
        "Report",
        foreign_keys="Report.reporter_citizen_id",
        back_populates="reporter_citizen",
        lazy="dynamic"
    )

    def __repr__(self):
        return f"<Citizen {self.email}>"
