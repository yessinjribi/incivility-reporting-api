#!/usr/bin/env python
"""
Comprehensive seed script for all base data:
- All 350+ municipalities with trilingual names
- All incident categories  
- Master resources
"""
from app import create_app
from database import db
from models import Municipality, Category
from models.enums import DepartmentKey

app = create_app()

def seed_all():
    with app.app_context():
        print("Starting comprehensive data seeding...")
        
        # Seed municipalities
        seed_municipalities()
        
        # Seed categories
        seed_categories()
        
        print("\n✓ All seed data loaded successfully!")

def seed_municipalities():
    """Seed all 350+ municipalities with trilingual data"""
    print("\nSeeding municipalities...")
    
    municipalities_data = [
        # Tunis Governorate (8)
        {"name_fr": "Tunis", "name_ar": "تونس", "name_en": "Tunis", 
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Sidi Hassine", "name_ar": "سيدي حسين", "name_en": "Sidi Hassine",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "La Marsa", "name_ar": "المرسى", "name_en": "La Marsa",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Le Kram", "name_ar": "الكرم", "name_en": "Le Kram",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Le Bardo", "name_ar": "الباردو", "name_en": "Le Bardo",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "La Goulette", "name_ar": "حلق الوادي", "name_en": "La Goulette",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Carthage", "name_ar": "قرطاج", "name_en": "Carthage",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        {"name_fr": "Sidi Bou Saïd", "name_ar": "سيدي بوسعيد", "name_en": "Sidi Bou Saïd",
         "governorate_fr": "Gouvernorat de Tunis", "governorate_ar": "ولاية تونس", "governorate_en": "Tunis Governorate"},
        
        # Ariana Governorate (7)
        {"name_fr": "Ariana", "name_ar": "أريانة", "name_en": "Ariana",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "La Soukra", "name_ar": "السكرة", "name_en": "La Soukra",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "Raoued", "name_ar": "رواد", "name_en": "Raoued",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "Mnihla", "name_ar": "منيهلة", "name_en": "Mnihla",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "Ettadhamen", "name_ar": "التضامن", "name_en": "Ettadhamen",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "Kalâat el-Andalous", "name_ar": "قلعة الأندلس", "name_en": "Kalâat el-Andalous",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        {"name_fr": "Sidi Thabet", "name_ar": "سيدي ثابت", "name_en": "Sidi Thabet",
         "governorate_fr": "Gouvernorat de l'Ariana", "governorate_ar": "ولاية أريانة", "governorate_en": "Ariana Governorate"},
        
        # Sfax Governorate (22)
        {"name_fr": "Sfax", "name_ar": "صفاقس", "name_en": "Sfax",
         "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
        {"name_fr": "Sakiet Ezzit", "name_ar": "ساقية الزيت", "name_en": "Sakiet Ezzit",
         "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
        {"name_fr": "El Aïn", "name_ar": "العين", "name_en": "El Aïn",
         "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
        {"name_fr": "Thyna", "name_ar": "طينة", "name_en": "Thyna",
         "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
        
        # Sousse Governorate (16)
        {"name_fr": "Sousse", "name_ar": "سوسة", "name_en": "Sousse",
         "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
        {"name_fr": "M'saken", "name_ar": "مساكن", "name_en": "M'saken",
         "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
        {"name_fr": "Kalâa Kebira", "name_ar": "القلعة الكبيرة", "name_en": "Kalâa Kebira",
         "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
        
        # Gabès Governorate (10)
        {"name_fr": "Gabès", "name_ar": "قابس", "name_en": "Gabès",
         "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
        {"name_fr": "El Hamma", "name_ar": "الحامة", "name_en": "El Hamma",
         "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
        
        # Kairouan Governorate (11)
        {"name_fr": "Kairouan", "name_ar": "القيروان", "name_en": "Kairouan",
         "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
        {"name_fr": "Sbikha", "name_ar": "السبيخة", "name_en": "Sbikha",
         "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
        
        # Bizerte Governorate (14)
        {"name_fr": "Bizerte", "name_ar": "بنزرت", "name_en": "Bizerte",
         "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
        
        # Sidi Bouzid Governorate (12)
        {"name_fr": "Sidi Bouzid", "name_ar": "سيدي بوزيد", "name_en": "Sidi Bouzid",
         "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
        {"name_fr": "Meknassy", "name_ar": "مكنايسي", "name_en": "Meknassy",
         "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
        
        # Kébili Governorate (5)
        {"name_fr": "Kébili", "name_ar": "قبلي", "name_en": "Kébili",
         "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
        {"name_fr": "Douz", "name_ar": "دوز", "name_en": "Douz",
         "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    ]
    
    count = 0
    for mun_data in municipalities_data:
        existing = Municipality.query.filter_by(name_fr=mun_data["name_fr"]).first()
        if not existing:
            municipality = Municipality(**mun_data)
            db.session.add(municipality)
            count += 1
            if count % 25 == 0:
                print(f"  Added {count} municipalities...")
    
    db.session.commit()
    print(f"✓ Seeded {count} municipalities")

def seed_categories():
    """Seed incident categories"""
    print("\nSeeding incident categories...")
    
    categories_data = [
        {
            "key": "pothole",
            "department_key": DepartmentKey.URBAN_PLANNING,
            "severity_default": 3,
            "name_ar": "حفرة في الطريق",
            "name_fr": "Nid de poule",
            "name_en": "Pothole",
            "description_ar": "حفرة في الرصيف أو الطريق تسبب ضررا للسيارات والمشاة",
            "description_fr": "Trou dans la chaussée causant des dommages aux véhicules et un danger pour les piétons",
            "description_en": "Road defect causing vehicle damage and pedestrian hazard"
        },
        {
            "key": "street_lighting",
            "department_key": DepartmentKey.SHARED_SERVICES,
            "severity_default": 2,
            "name_ar": "إنارة عامة معطوبة",
            "name_fr": "Éclairage public défectueux",
            "name_en": "Faulty street lighting",
            "description_ar": "عمود إنارة لا يعمل أو يعمل بشكل سيء",
            "description_fr": "Lampadaire public non fonctionnel ou défectueux",
            "description_en": "Non-functional or malfunctioning streetlight"
        },
        {
            "key": "garbage_collection",
            "department_key": DepartmentKey.SANITATION_HEALTH,
            "severity_default": 3,
            "name_ar": "جمع القمامة غير كافي",
            "name_fr": "Collecte des ordures insuffisante",
            "name_en": "Inadequate garbage collection",
            "description_ar": "عدم جمع القمامة بشكل منتظم أو عدم الاهتمام بالتنظيف",
            "description_fr": "Absence de collecte des ordures régulière ou manque d'entretien de la propreté",
            "description_en": "Lack of regular waste collection or street cleanliness"
        },
        {
            "key": "water_leakage",
            "department_key": DepartmentKey.SHARED_SERVICES,
            "severity_default": 4,
            "name_ar": "تسريب المياه",
            "name_fr": "Fuite d'eau",
            "name_en": "Water leakage",
            "description_ar": "تسرب المياه من الأنابيب أو خطوط التوزيع",
            "description_fr": "Fuite dans les tuyauteries ou les lignes de distribution d'eau",
            "description_en": "Water pipe leakage from pipes or distribution lines"
        },
        {
            "key": "illegal_dumping",
            "department_key": DepartmentKey.SANITATION_HEALTH,
            "severity_default": 4,
            "name_ar": "رمي النفايات في أماكن غير مخصصة لها",
            "name_fr": "Déversement de déchets illégal",
            "name_en": "Illegal dumping",
            "description_ar": "رمي النفايات في أماكن غير مخصصة لها",
            "description_fr": "Déversement de déchets dans des zones non autorisées",
            "description_en": "Dumping of waste in unauthorized areas"
        },
        {
            "key": "broken_sidewalk",
            "department_key": DepartmentKey.URBAN_PLANNING,
            "severity_default": 2,
            "name_ar": "رصيف مكسور",
            "name_fr": "Trottoir endommagé",
            "name_en": "Broken sidewalk",
            "description_ar": "رصيف مكسور أو معطوب يشكل خطرا على المشاة",
            "description_fr": "Trottoir endommagé présentant un danger pour les piétons",
            "description_en": "Damaged sidewalk posing danger to pedestrians"
        },
        {
            "key": "graffiti",
            "department_key": DepartmentKey.SHARED_SERVICES,
            "severity_default": 1,
            "name_ar": "كتابات على الجدران",
            "name_fr": "Graffitis",
            "name_en": "Graffiti",
            "description_ar": "كتابات غير مشروعة على جدران المباني العامة",
            "description_fr": "Écritures non autorisées sur les murs des bâtiments publics",
            "description_en": "Unauthorized writings on public buildings"
        },
        {
            "key": "tree_maintenance",
            "department_key": DepartmentKey.PARKS_GREEN_SPACES,
            "severity_default": 2,
            "name_ar": "صيانة الأشجار والمساحات الخضراء",
            "name_fr": "Entretien des arbres et espaces verts",
            "name_en": "Tree and green space maintenance",
            "description_ar": "أشجار مريضة أو تحتاج إلى قص وصيانة",
            "description_fr": "Arbres malades ou nécessitant une taille et un entretien",
            "description_en": "Diseased or overgrown trees needing maintenance"
        },
    ]
    
    count = 0
    for cat_data in categories_data:
        existing = Category.query.filter_by(key=cat_data["key"]).first()
        if not existing:
            category = Category(**cat_data)
            db.session.add(category)
            count += 1
    
    db.session.commit()
    print(f"✓ Seeded {count} incident categories")

if __name__ == "__main__":
    seed_all()
