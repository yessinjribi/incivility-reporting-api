#!/usr/bin/env python3
"""
Seed data for IncidentCategory with resource requirements per incident type.
Run this after migrations: python seed_incidents.py
"""

from app import db, app
from models.incident_category import IncidentCategoryModel


def seed_incident_categories():
    """Populate IncidentCategory table with 8 incident types and resource requirements"""
    
    # Clear existing data (optional - comment out if you want to preserve)
    # IncidentCategoryModel.query.delete()
    
    incident_categories = [
        {
            "category": "pothole",
            "assigned_department": "sanitation_health",
            "description": "Road surface damage requiring repair or filling",
            "required_workers": 2,
            "required_trucks": 0,
            "required_equipment": ["road_roller", "asphalt_spreader"],
            "required_consumables": ["asphalt", "sand"],
            "base_priority_score": 6,
        },
        {
            "category": "graffiti",
            "assigned_department": "sanitation_health",
            "description": "Graffiti removal and surface cleaning",
            "required_workers": 1,
            "required_trucks": 0,
            "required_equipment": ["pressure_washer", "painting_tools"],
            "required_consumables": ["paint", "cleaning_solution"],
            "base_priority_score": 4,
        },
        {
            "category": "flooding",
            "assigned_department": "shared_services",
            "description": "Water accumulation requiring drainage assistance",
            "required_workers": 3,
            "required_trucks": 1,
            "required_equipment": ["drainage_pump", "water_truck"],
            "required_consumables": ["drainage_pipes"],
            "base_priority_score": 9,
        },
        {
            "category": "damaged_infrastructure",
            "assigned_department": "urban_planning",
            "description": "Damaged street furniture, signs, or public infrastructure",
            "required_workers": 2,
            "required_trucks": 1,
            "required_equipment": ["lifting_crane", "welding_equipment"],
            "required_consumables": ["steel_materials", "bolts"],
            "base_priority_score": 7,
        },
        {
            "category": "illegal_dumping",
            "assigned_department": "sanitation_health",
            "description": "Illegal waste dumping site requiring cleanup",
            "required_workers": 3,
            "required_trucks": 2,
            "required_equipment": ["excavator", "waste_compactor"],
            "required_consumables": ["waste_bags", "gloves"],
            "base_priority_score": 8,
        },
        {
            "category": "street_cleaning",
            "assigned_department": "sanitation_health",
            "description": "General street cleaning and debris removal",
            "required_workers": 2,
            "required_trucks": 1,
            "required_equipment": ["sweeper", "broom"],
            "required_consumables": ["waste_bags", "cleaning_supplies"],
            "base_priority_score": 3,
        },
        {
            "category": "street_lighting",
            "assigned_department": "shared_services",
            "description": "Street light repair or maintenance",
            "required_workers": 2,
            "required_trucks": 1,
            "required_equipment": ["lift_bucket", "electrical_tools"],
            "required_consumables": ["light_bulbs", "electrical_parts"],
            "base_priority_score": 5,
        },
        {
            "category": "water_supply",
            "assigned_department": "shared_services",
            "description": "Water system issues requiring maintenance",
            "required_workers": 2,
            "required_trucks": 1,
            "required_equipment": ["water_meter", "pipe_wrench"],
            "required_consumables": ["pipes", "valves"],
            "base_priority_score": 9,
        },
    ]

    for data in incident_categories:
        # Check if already exists
        existing = IncidentCategoryModel.query.filter_by(category=data["category"]).first()
        if existing:
            print(f"⏭️  Skipping {data['category']} (already exists)")
            continue
        
        incident = IncidentCategoryModel(**data)
        db.session.add(incident)
        print(f"✅ Created: {data['category']} (priority: {data['base_priority_score']})")

    db.session.commit()
    print("\n🎉 Incident categories seeded successfully!")


if __name__ == "__main__":
    with app.app_context():
        seed_incident_categories()
