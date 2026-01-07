from database import db


class IncidentCategoryModel(db.Model):
    """Incident categories with required resources"""
    __tablename__ = "incident_categories"
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    category = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=True)
    assigned_department = db.Column(db.String(50), nullable=False)  # Stores department key as string
    
    # Required resources (stored as integers)
    required_workers = db.Column(db.Integer, default=1)  # Number of workers needed
    required_trucks = db.Column(db.Integer, default=0)   # Number of garbage trucks
    required_equipment = db.Column(db.String(255), nullable=True)  # Equipment needed (JSON array as string)
    required_consumables = db.Column(db.String(255), nullable=True)  # Consumables needed (JSON array as string)
    
    # Priority calculation
    base_priority_score = db.Column(db.Integer, default=5)  # 1-10 scale
    
    # Budget - standard cost to resolve this type of incident
    standard_resolution_cost = db.Column(db.Float, nullable=True, default=150.0)
    
    created_at = db.Column(db.DateTime, default=lambda: __import__('datetime').datetime.utcnow())
    
    def __repr__(self):
        return f"<IncidentCategory {self.category}>"
    
    def to_dict(self):
        return {
            "id": self.id,
            "category": self.category,
            "description": self.description,
            "assigned_department": self.assigned_department,
            "required_workers": self.required_workers,
            "required_trucks": self.required_trucks,
            "required_equipment": self.required_equipment,
            "required_consumables": self.required_consumables,
            "base_priority_score": self.base_priority_score,
            "standard_resolution_cost": self.standard_resolution_cost
        }
