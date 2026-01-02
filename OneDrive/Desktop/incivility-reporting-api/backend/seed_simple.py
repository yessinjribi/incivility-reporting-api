#!/usr/bin/env python
from app import create_app
from database import db
from models import Municipality

app = create_app()
with app.app_context():
    # Just add a few municipalities for testing
    test_muns = [
        {"name_fr": "Tunis", "name_ar": "تونس", "name_en": "Tunis", 
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Sfax", "name_ar": "صفاقس", "name_en": "Sfax",
         "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
        {"name_fr": "Sousse", "name_ar": "سوسة", "name_en": "Sousse",
         "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
        {"name_fr": "Gabès", "name_ar": "قابس", "name_en": "Gabès",
         "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
        {"name_fr": "Kairouan", "name_ar": "القيروان", "name_en": "Kairouan",
         "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    ]
    
    for mun_data in test_muns:
        existing = Municipality.query.filter_by(name_fr=mun_data["name_fr"]).first()
        if not existing:
            mun = Municipality(**mun_data)
            db.session.add(mun)
            print(f"Added {mun_data['name_fr']} with ID: {mun.id}")
    
    db.session.commit()
    print("Municipalities seeded!")
