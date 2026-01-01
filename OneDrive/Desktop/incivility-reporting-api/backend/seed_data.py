# file name: seed_data.py
"""
Seed script for Public Incivility Management API
Run: python seed_data.py
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from datetime import datetime
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from database import db
from models.enums import DepartmentKey, ResourceType
from models.category import Category
from models.municipality import Municipality
from database import db
from models.enums import DepartmentKey
from models.citizen import Citizen  # Add this
from models.municipality_official import MunicipalityOfficial
from models.report import Report
from models.resource import Resource
from models.municipality_resource_inventory import MunicipalityResourceInventory
from models.incident_category_resource_requirement import IncidentCategoryResourceRequirement


# Database connection
# Update these values according to your configuration
DATABASE_URL = "postgresql://postgres:Yessin7*2@localhost:5432/incivility_reports_dev"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def seed_categories(session):
    """Seed categories with severity scores and multilingual data"""
    print("Seeding categories...")
    
    categories_data = [
        {
            "key": "damaged_park_bench",
            "department_key": DepartmentKey.PARKS_GREEN_SPACES,
            "severity_default": 2,
            "name_ar": "مقعد حديقة تالف",
            "name_fr": "Banc de parc endommagé",
            "name_en": "Damaged park bench",
            "description_ar": "مقعد في الحديقة مكسور أو تالف يحتاج للإصلاح",
            "description_fr": "Banc dans le parc cassé ou endommagé nécessitant une réparation",
            "description_en": "Bench in the park broken or damaged requiring repair"
        },
        {
            "key": "damaged_playground_equipment",
            "department_key": DepartmentKey.PARKS_GREEN_SPACES,
            "severity_default": 3,
            "name_ar": "معدات ملعب أطفال تالفة",
            "name_fr": "Équipement de terrain de jeu endommagé",
            "name_en": "Damaged playground equipment",
            "description_ar": "أرجوحة أو ألعاب أطفال تالفة تشكل خطرًا على السلامة",
            "description_fr": "Balangoire ou jeux pour enfants endommagés présentant un risque pour la sécurité",
            "description_en": "Swing or children's games damaged posing a safety risk"
        },
        {
            "key": "pothole",
            "department_key": DepartmentKey.URBAN_PLANNING,
            "severity_default": 3,
            "name_ar": "حفرة في الطريق",
            "name_fr": "Nid de poule",
            "name_en": "Pothole",
            "description_ar": "حفرة في الطريق العام تشكل خطراً على المركبات والمشاة",
            "description_fr": "Trou dans la route publique présentant un danger pour les véhicules et les piétons",
            "description_en": "Hole in public road posing danger to vehicles and pedestrians"
        },
        {
            "key": "illegal_construction",
            "department_key": DepartmentKey.URBAN_PLANNING,
            "severity_default": 4,
            "name_ar": "بناء غير قانوني",
            "name_fr": "Construction illégale",
            "name_en": "Illegal construction",
            "description_ar": "بناء أو تعديلات بدون ترخيص بلدي",
            "description_fr": "Construction ou modifications sans permis municipal",
            "description_en": "Construction or modifications without municipal permit"
        },
        {
            "key": "building_collapse_risk",
            "department_key": DepartmentKey.URBAN_PLANNING,
            "severity_default": 5,
            "name_ar": "خطر انهيار مبنى",
            "name_fr": "Risque d'effondrement de bâtiment",
            "name_en": "Building collapse risk",
            "description_ar": "مبنى متهالك أو شقوق هيكلية تشكل خطر الانهيار",
            "description_fr": "Bâtiment délabré ou fissures structurelles présentant un risque d'effondrement",
            "description_en": "Dilapidated building or structural cracks posing collapse risk"
        },
        {
            "key": "illegal_dumping",
            "department_key": DepartmentKey.SANITATION_HEALTH,
            "severity_default": 4,
            "name_ar": "رمي النفايات بشكل عشوائي",
            "name_fr": "Décharge sauvage",
            "name_en": "Illegal dumping",
            "description_ar": "رمي النفايات في أماكن غير مخصصة لها",
            "description_fr": "Déversement de déchets dans des zones non autorisées",
            "description_en": "Dumping of waste in unauthorized areas"
        },
        {
            "key": "overflowing_trash_bin",
            "department_key": DepartmentKey.SANITATION_HEALTH,
            "severity_default": 3,
            "name_ar": "حاوية نفايات ممتلئة",
            "name_fr": "Poubelle débordante",
            "name_en": "Overflowing trash bin",
            "description_ar": "حاوية نفايات ممتلئة تتسبب في انتشار القمامة والروائح",
            "description_fr": "Bac à ordures plein causant la dispersion des déchets et des odeurs",
            "description_en": "Full trash bin causing waste dispersion and odors"
        },
        {
            "key": "stray_animals",
            "department_key": DepartmentKey.SANITATION_HEALTH,
            "severity_default": 3,
            "name_ar": "حيوانات ضالة",
            "name_fr": "Animaux errants",
            "name_en": "Stray animals",
            "description_ar": "كلاب أو قطط ضالة تشكل خطراً على السلامة العامة",
            "description_fr": "Chiens ou chats errants présentant un risque pour la sécurité publique",
            "description_en": "Stray dogs or cats posing public safety risk"
        },
        {
            "key": "broken_streetlight",
            "department_key": DepartmentKey.SHARED_SERVICES,
            "severity_default": 2,
            "name_ar": "عمود إنارة مكسور",
            "name_fr": "Réverbère cassé",
            "name_en": "Broken streetlight",
            "description_ar": "عمود إنارة عامة لا يعمل، يؤثر على السلامة الليلية",
            "description_fr": "Lampadaire public non fonctionnel, affectant la sécurité nocturne",
            "description_en": "Non-functional public streetlight affecting nighttime safety"
        },
        {
            "key": "traffic_sign_missing",
            "department_key": DepartmentKey.SHARED_SERVICES,
            "severity_default": 4,
            "name_ar": "علامة مرور مفقودة",
            "name_fr": "Panneau de signalisation manquant",
            "name_en": "Traffic sign missing",
            "description_ar": "علامة مرورية أو إشارة مفقودة أو مكسورة",
            "description_fr": "Panneau de signalisation routière manquant ou cassé",
            "description_en": "Road traffic sign missing or broken"
        }
    ]
    
    for cat_data in categories_data:
        # Check if category already exists
        existing = session.query(Category).filter_by(key=cat_data["key"]).first()
        if not existing:
            category = Category(**cat_data)
            session.add(category)
            print(f"  Added category: {cat_data['key']}")
        else:
            print(f"  Category already exists: {cat_data['key']}")
    
    session.commit()
    print(f"Seeded {len(categories_data)} categories")

def seed_municipalities(session):
    """Seed all 350 municipalities with trilingual data"""
    print("Seeding municipalities...")
    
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
    
    # Ben Arous Governorate (12)
    {"name_fr": "Ben Arous", "name_ar": "بن عروس", "name_en": "Ben Arous",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "El Mourouj", "name_ar": "المروج", "name_en": "El Mourouj",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Mohamedia", "name_ar": "المحمدية", "name_en": "Mohamedia",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Radès", "name_ar": "رادس", "name_en": "Radès",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Fouchana", "name_ar": "فوشانة", "name_en": "Fouchana",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Hammam Lif", "name_ar": "حمام الأنف", "name_en": "Hammam Lif",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Bou Mhel el-Bassatine", "name_ar": "بومهل البساتين", "name_en": "Bou Mhel el-Bassatine",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Ezzahra", "name_ar": "الزهراء", "name_en": "Ezzahra",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Hammam Chott", "name_ar": "حمام الشط", "name_en": "Hammam Chott",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Mornag", "name_ar": "المرناق", "name_en": "Mornag",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Mégrine", "name_ar": "مقرين", "name_en": "Mégrine",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Naassen", "name_ar": "نعسان", "name_en": "Naassen",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    {"name_fr": "Khalidia", "name_ar": "الخالدية", "name_en": "Khalidia",
     "governorate_fr": "Gouvernorat de Ben Arous", "governorate_ar": "ولاية بن عروس", "governorate_en": "Ben Arous Governorate"},
    
    # Manouba Governorate (10)
    {"name_fr": "La Manouba", "name_ar": "المنوبة", "name_en": "La Manouba",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Douar Hicher", "name_ar": "دوار هيشر", "name_en": "Douar Hicher",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Oued Ellil", "name_ar": "وادي الليل", "name_en": "Oued Ellil",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Djedeida", "name_ar": "الجديدة", "name_en": "Djedeida",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Tebourba", "name_ar": "طبربة", "name_en": "Tebourba",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Den Den", "name_ar": "الدندان", "name_en": "Den Den",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Mornaguia", "name_ar": "المرناقية", "name_en": "Mornaguia",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "El Bassatine", "name_ar": "البساتين", "name_en": "El Bassatine",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "Borj El Amri", "name_ar": "برج العامري", "name_en": "Borj El Amri",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    {"name_fr": "El Batan", "name_ar": "البطان", "name_en": "El Batan",
     "governorate_fr": "Gouvernorat de la Manouba", "governorate_ar": "ولاية منوبة", "governorate_en": "Manouba Governorate"},
    
    # Sfax Governorate (22)
    {"name_fr": "Sfax", "name_ar": "صفاقس", "name_en": "Sfax",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Sakiet Ezzit", "name_ar": "ساقية الزيت", "name_en": "Sakiet Ezzit",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Sakiet Eddaïer", "name_ar": "ساقية الدائر", "name_en": "Sakiet Eddaïer",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "El Aïn", "name_ar": "العين", "name_en": "El Aïn",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Gremda", "name_ar": "قرمدة", "name_en": "Gremda",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Ouabed Khazanet", "name_ar": "وادي خزانات", "name_en": "Ouabed Khazanet",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Thyna", "name_ar": "طينة", "name_en": "Thyna",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "El Amra", "name_ar": "العامرة", "name_en": "El Amra",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Chihia", "name_ar": "الشيحية", "name_en": "Chihia",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Nadhour-Sidi Ali Ben Abed", "name_ar": "الناظور-سيدي علي بن عابد", "name_en": "Nadhour-Sidi Ali Ben Abed",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Hadjeb", "name_ar": "الحاجب", "name_en": "Hadjeb",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Hazeg Ellouza", "name_ar": "حازق اللوزة", "name_en": "Hazeg Ellouza",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Aachech-Aouadna-Boujarbou-Majel Draj", "name_ar": "العشاش-العوادنة-بوجربوع-مجال الدرج", "name_en": "Aachech-Aouadna-Boujarbou-Majel Draj",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Ennasr", "name_ar": "النصر", "name_en": "Ennasr",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Mahrès", "name_ar": "المحرس", "name_en": "Mahrès",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Kerkennah", "name_ar": "قرقنة", "name_en": "Kerkennah",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Skhira", "name_ar": "الصخيرة", "name_en": "Skhira",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Agareb", "name_ar": "عقارب", "name_en": "Agareb",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "El Hencha", "name_ar": "الحنشة", "name_en": "El Hencha",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Bir Ali Ben Khalifa", "name_ar": "بئر علي بن خليفة", "name_en": "Bir Ali Ben Khalifa",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Graïba", "name_ar": "الغريبة", "name_en": "Graïba",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Menzel Chaker", "name_ar": "منزل شاكر", "name_en": "Menzel Chaker",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    {"name_fr": "Jebiniana", "name_ar": "جبنيانة", "name_en": "Jebiniana",
     "governorate_fr": "Gouvernorat de Sfax", "governorate_ar": "ولاية صفاقس", "governorate_en": "Sfax Governorate"},
    
    # Sousse Governorate (16)
    {"name_fr": "Sousse", "name_ar": "سوسة", "name_en": "Sousse",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "M'saken", "name_ar": "مساكن", "name_en": "M'saken",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Kalâa Kebira", "name_ar": "القلعة الكبيرة", "name_en": "Kalâa Kebira",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Kalâa Seghira", "name_ar": "القلعة الصغيرة", "name_en": "Kalâa Seghira",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Hammam Sousse", "name_ar": "حمام سوسة", "name_en": "Hammam Sousse",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Akouda", "name_ar": "أكودة", "name_en": "Akouda",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Zaouiet Sousse", "name_ar": "زاوية سوسة", "name_en": "Zaouiet Sousse",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Ezzouhour", "name_ar": "الزهور", "name_en": "Ezzouhour",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Messaadine", "name_ar": "مسعدين", "name_en": "Messaadine",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Ksibet Thrayet", "name_ar": "قصيبة الثريات", "name_en": "Ksibet Thrayet",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Sidi Bou Ali", "name_ar": "سيدي بو علي", "name_en": "Sidi Bou Ali",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Enfida", "name_ar": "النفيضة", "name_en": "Enfida",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Bouficha", "name_ar": "بوفيشة", "name_en": "Bouficha",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Hergla", "name_ar": "هرقلة", "name_en": "Hergla",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Chott Meriem", "name_ar": "شط مريم", "name_en": "Chott Meriem",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Sidi El Hani", "name_ar": "سيدي الهاني", "name_en": "Sidi El Hani",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    {"name_fr": "Kondar", "name_ar": "كندار", "name_en": "Kondar",
     "governorate_fr": "Gouvernorat de Sousse", "governorate_ar": "ولاية سوسة", "governorate_en": "Sousse Governorate"},
    
    # Kairouan Governorate (11)
    {"name_fr": "Kairouan", "name_ar": "القيروان", "name_en": "Kairouan",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Sisseb-Driaat", "name_ar": "سيسيب-الدرايعات", "name_en": "Sisseb-Driaat",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Raqqada", "name_ar": "رقادة", "name_en": "Raqqada",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Chaouachi", "name_ar": "الشواشي", "name_en": "Chaouachi",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Abida", "name_ar": "عبيدة", "name_en": "Abida",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Aïn El Beïdha", "name_ar": "عين البيضاء", "name_en": "Aïn El Beïdha",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Hajeb El Ayoun", "name_ar": "حاجب العيون", "name_en": "Hajeb El Ayoun",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Chraitia-Ksour", "name_ar": "شرايطية-الكسور", "name_en": "Chraitia-Ksour",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Jhina", "name_ar": "جهينة", "name_en": "Jhina",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Oueslatia", "name_ar": "وسلاتية", "name_en": "Oueslatia",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Sbikha", "name_ar": "السبيخة", "name_en": "Sbikha",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Nasrallah", "name_ar": "نصر الله", "name_en": "Nasrallah",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Chebika", "name_ar": "الشبيكة", "name_en": "Chebika",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Aïn Djeloula", "name_ar": "عين الجلولة", "name_en": "Aïn Djeloula",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Echrarda", "name_ar": "الشراردة", "name_en": "Echrarda",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Bou Hajla", "name_ar": "بوحجلة", "name_en": "Bou Hajla",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "Menzel Mehiri", "name_ar": "منزل محيري", "name_en": "Menzel Mehiri",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    {"name_fr": "El Alâa", "name_ar": "العلا", "name_en": "El Alâa",
     "governorate_fr": "Gouvernorat de Kairouan", "governorate_ar": "ولاية القيروان", "governorate_en": "Kairouan Governorate"},
    
    # Bizerte Governorate (14)
    {"name_fr": "Bizerte", "name_ar": "بنزرت", "name_en": "Bizerte",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Menzel Bourguiba", "name_ar": "منزل بورقيبة", "name_en": "Menzel Bourguiba",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Mateur", "name_ar": "ماطر", "name_en": "Mateur",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Joumine", "name_ar": "جمين", "name_en": "Joumine",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Ras Jebel", "name_ar": "رأس الجبل", "name_en": "Ras Jebel",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Ghezala", "name_ar": "غزالة", "name_en": "Ghezala",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Menzel Jemil", "name_ar": "منزل جميل", "name_en": "Menzel Jemil",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Tinja", "name_ar": "تينجة", "name_en": "Tinja",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Utique", "name_ar": "أوتيك", "name_en": "Utique",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Menzel Abderrahmane", "name_ar": "منزل عبد الرحمان", "name_en": "Menzel Abderrahmane",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "El Hachachna", "name_ar": "الحشاشنة", "name_en": "El Hachachna",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "El Alia", "name_ar": "العالية", "name_en": "El Alia",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Sejnane", "name_ar": "سجنان", "name_en": "Sejnane",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Metline", "name_ar": "متلين", "name_en": "Metline",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Raf Raf", "name_ar": "رفراف", "name_en": "Raf Raf",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Ghar El Melh", "name_ar": "غار الملح", "name_en": "Ghar El Melh",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    {"name_fr": "Aousja", "name_ar": "أوسجة", "name_en": "Aousja",
     "governorate_fr": "Gouvernorat de Bizerte", "governorate_ar": "ولاية بنزرت", "governorate_en": "Bizerte Governorate"},
    
    # Gabès Governorate (10)
    {"name_fr": "Gabès", "name_ar": "قابس", "name_en": "Gabès",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "El Hamma", "name_ar": "الحامة", "name_en": "El Hamma",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Ghannouch", "name_ar": "غنوش", "name_en": "Ghannouch",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Teboulbou", "name_ar": "تبلبو", "name_en": "Teboulbou",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Chenini Nahal", "name_ar": "شنني نحال", "name_en": "Chenini Nahal",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Kettana", "name_ar": "كتانة", "name_en": "Kettana",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Bouchemma", "name_ar": "بوشمعة", "name_en": "Bouchemma",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Mareth", "name_ar": "مارث", "name_en": "Mareth",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Métouia", "name_ar": "المطوية", "name_en": "Métouia",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Dkhilet Toujane", "name_ar": "دخيلة توجان", "name_en": "Dkhilet Toujane",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Menzel El Habib", "name_ar": "منزل الحبيب", "name_en": "Menzel El Habib",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Oudhref", "name_ar": "وذرف", "name_en": "Oudhref",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Zarat", "name_ar": "زرات", "name_en": "Zarat",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Nouvelle Matmata", "name_ar": "مطماطة الجديدة", "name_en": "Nouvelle Matmata",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    {"name_fr": "Matmata", "name_ar": "مطماطة", "name_en": "Matmata",
     "governorate_fr": "Gouvernorat de Gabès", "governorate_ar": "ولاية قابس", "governorate_en": "Gabès Governorate"},
    
    # Gafsa Governorate (11)
    {"name_fr": "Gafsa", "name_ar": "قفصة", "name_en": "Gafsa",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Métlaoui", "name_ar": "متلوي", "name_en": "Métlaoui",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "El Ksar", "name_ar": "القصر", "name_en": "El Ksar",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Redeyef", "name_ar": "الرديف", "name_en": "Redeyef",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Moularès", "name_ar": "مولاريس", "name_en": "Moularès",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Zannouch", "name_ar": "زانوش", "name_en": "Zannouch",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Belkhir", "name_ar": "بلخير", "name_en": "Belkhir",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "El Guettar", "name_ar": "القطار", "name_en": "El Guettar",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Mdhilla", "name_ar": "المظيلة", "name_en": "Mdhilla",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Lela", "name_ar": "للة", "name_en": "Lela",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Sened", "name_ar": "سند", "name_en": "Sened",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Sidi Aïch", "name_ar": "سيدي عيش", "name_en": "Sidi Aïch",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    {"name_fr": "Sidi Boubaker", "name_ar": "سيدي بوبكر", "name_en": "Sidi Boubaker",
     "governorate_fr": "Gouvernorat de Gafsa", "governorate_ar": "ولاية قفصة", "governorate_en": "Gafsa Governorate"},
    
    # Monastir Governorate (31)
    {"name_fr": "Monastir", "name_ar": "المنستير", "name_en": "Monastir",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Moknine", "name_ar": "المكنين", "name_en": "Moknine",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Jemmal", "name_ar": "جمال", "name_en": "Jemmal",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Ksar Hellal", "name_ar": "قصر هلال", "name_en": "Ksar Hellal",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Téboulba", "name_ar": "طبلبة", "name_en": "Téboulba",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Ouerdanine", "name_ar": "الوردانين", "name_en": "Ouerdanine",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Bekalta", "name_ar": "البقالطة", "name_en": "Bekalta",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Zéramdine", "name_ar": "الزرمدين", "name_en": "Zéramdine",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Tlelsa", "name_ar": "تلالسة", "name_en": "Tlelsa",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Bembla-Mnara", "name_ar": "بمبلة-المنارة", "name_en": "Bembla-Mnara",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Sidi Jedidi", "name_ar": "سيدي جديد", "name_en": "Sidi Jedidi",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Bennane-Bodheur", "name_ar": "بنان-بودهير", "name_en": "Bennane-Bodheur",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Ksibet el-Médiouni", "name_ar": "قصيبة المديوني", "name_en": "Ksibet el-Médiouni",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Sayada", "name_ar": "صيادة", "name_en": "Sayada",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Menzel Hayet", "name_ar": "منزل حياة", "name_en": "Menzel Hayet",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Menzel Ennour", "name_ar": "منزل النور", "name_en": "Menzel Ennour",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Sahline Moôtmar", "name_ar": "ساحلين معتمر", "name_en": "Sahline Moôtmar",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Khniss", "name_ar": "الخنيس", "name_en": "Khniss",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Touza", "name_ar": "طوظة", "name_en": "Touza",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Zaouiet Kontoch", "name_ar": "زاوية قنطوش", "name_en": "Zaouiet Kontoch",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Amiret Touazra", "name_ar": "عميرة توزرة", "name_en": "Amiret Touazra",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Bouhjar", "name_ar": "بوحجر", "name_en": "Bouhjar",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Lamta", "name_ar": "لمطة", "name_en": "Lamta",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Cherahil", "name_ar": "الشراحيل", "name_en": "Cherahil",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Sidi Bennour", "name_ar": "سيدي بنور", "name_en": "Sidi Bennour",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Menzel Fersi", "name_ar": "منزل فارسي", "name_en": "Menzel Fersi",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "El Ghnada", "name_ar": "الغناية", "name_en": "El Ghnada",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "El Masdour-Menzel Harb", "name_ar": "المسدور-منزل حرب", "name_en": "El Masdour-Menzel Harb",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Amiret El Fhoul", "name_ar": "عميرة الفحول", "name_en": "Amiret El Fhoul",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Amiret Hajjaj", "name_ar": "عميرة الحجاج", "name_en": "Amiret Hajjaj",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Sidi Ameur-Mesjed-Aïssa", "name_ar": "سيدي عامر-مسجد عيسى", "name_en": "Sidi Ameur-Mesjed-Aïssa",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Beni Hassen", "name_ar": "بني حسان", "name_en": "Beni Hassen",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
    {"name_fr": "Menzel Kamel", "name_ar": "منزل كامل", "name_en": "Menzel Kamel",
     "governorate_fr": "Gouvernorat de Monastir", "governorate_ar": "ولاية المنستير", "governorate_en": "Monastir Governorate"},
        # Nabeul Governorate (27 municipalities - continued)
    {"name_fr": "Hammamet", "name_ar": "حمامات", "name_en": "Hammamet",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Kélibia", "name_ar": "قليبية", "name_en": "Kélibia",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Dar Chaâbane", "name_ar": "دار شعبان", "name_en": "Dar Chaâbane",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Menzel Temime", "name_ar": "منزل تميم", "name_en": "Menzel Temime",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Korba", "name_ar": "قربة", "name_en": "Korba",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Soliman", "name_ar": "سليمان", "name_en": "Soliman",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Takelsa", "name_ar": "تكلسة", "name_en": "Takelsa",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Béni Khiar", "name_ar": "بني خيار", "name_en": "Béni Khiar",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Menzel Bouzelfa", "name_ar": "منزل بوزلفة", "name_en": "Menzel Bouzelfa",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Fondouk Jedid-Seltene", "name_ar": "فندق جديد-سلطن", "name_en": "Fondouk Jedid-Seltene",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Béni Khalled", "name_ar": "بني خلاد", "name_en": "Béni Khalled",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Tazougrane-Boukrim-Zaouiet El Mgaies", "name_ar": "تزغران-بوكريم-زاوية المقايس", "name_en": "Tazougrane-Boukrim-Zaouiet El Mgaies",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Chrifet-Boucharray", "name_ar": "الشريفات-بوشعراي", "name_en": "Chrifet-Boucharray",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Bou Argoub", "name_ar": "بو عرقوب", "name_en": "Bou Argoub",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Somâa", "name_ar": "صمعة", "name_en": "Somâa",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Menzel Horr", "name_ar": "منزل حر", "name_en": "Menzel Horr",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Azmour", "name_ar": "أزمور", "name_en": "Azmour",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Dar Allouch", "name_ar": "دار علوش", "name_en": "Dar Allouch",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "El Mida", "name_ar": "الميدة", "name_en": "El Mida",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Korbous", "name_ar": "قربص", "name_en": "Korbous",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "El Maâmoura", "name_ar": "المعمورة", "name_en": "El Maâmoura",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Zaouiet Djedidi", "name_ar": "زاوية الجديدي", "name_en": "Zaouiet Djedidi",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "El Haouaria", "name_ar": "الحوارية", "name_en": "El Haouaria",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Tazarka", "name_ar": "تازركة", "name_en": "Tazarka",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Hammam Ghezèze", "name_ar": "حمام غزاز", "name_en": "Hammam Ghezèze",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    {"name_fr": "Grombalia", "name_ar": "قرمبالية", "name_en": "Grombalia",
     "governorate_fr": "Gouvernorat de Nabeul", "governorate_ar": "ولاية نابل", "governorate_en": "Nabeul Governorate"},
    
    # Béja Governorate (12)
    {"name_fr": "Béja", "name_ar": "باجة", "name_en": "Béja",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Ouchtata-Jmila", "name_ar": "أوشتاتة-جميلة", "name_en": "Ouchtata-Jmila",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Medjez el-Bab", "name_ar": "مجاز الباب", "name_en": "Medjez el-Bab",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Testour", "name_ar": "تستور", "name_en": "Testour",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "El Maâgoula", "name_ar": "المعقولية", "name_en": "El Maâgoula",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Téboursouk", "name_ar": "تبورسوق", "name_en": "Téboursouk",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Thibar", "name_ar": "ثيبار", "name_en": "Thibar",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Amdoun", "name_ar": "عمدون", "name_en": "Amdoun",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Goubellat", "name_ar": "قبليط", "name_en": "Goubellat",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Sidi Ismaïl", "name_ar": "سيدي إسماعيل", "name_en": "Sidi Ismaïl",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Slouguia", "name_ar": "سلوقية", "name_en": "Slouguia",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    {"name_fr": "Nefza", "name_ar": "نفزة", "name_en": "Nefza",
     "governorate_fr": "Gouvernorat de Béja", "governorate_ar": "ولاية باجة", "governorate_en": "Béja Governorate"},
    
    # Jendouba Governorate (14)
    {"name_fr": "Jendouba", "name_ar": "جندوبة", "name_en": "Jendouba",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Balta-Bou Aouane", "name_ar": "بلطة-بو عوان", "name_en": "Balta-Bou Aouane",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Bou Salem", "name_ar": "بوسالم", "name_en": "Bou Salem",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Aïn Sobh-Nadhour", "name_ar": "عين الصبح-النظور", "name_en": "Aïn Sobh-Nadhour",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Jouaouda", "name_ar": "جوعدة", "name_en": "Jouaouda",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Khmairia", "name_ar": "الخمائرية", "name_en": "Khmairia",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Souk Sebt", "name_ar": "سوق السبت", "name_en": "Souk Sebt",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Tabarka", "name_ar": "طبرقة", "name_en": "Tabarka",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Ghardimaou", "name_ar": "غار الدماء", "name_en": "Ghardimaou",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Oued Meliz", "name_ar": "وادي مليز", "name_en": "Oued Meliz",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Kalaa-Maaden-Farksan", "name_ar": "قلعة معادن-فركسان", "name_en": "Kalaa-Maaden-Farksan",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Aïn Draham", "name_ar": "عين دراهم", "name_en": "Aïn Draham",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Fernana", "name_ar": "فرنانة", "name_en": "Fernana",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    {"name_fr": "Beni M'Tir", "name_ar": "بني متير", "name_en": "Beni M'Tir",
     "governorate_fr": "Gouvernorat de Jendouba", "governorate_ar": "ولاية جندوبة", "governorate_en": "Jendouba Governorate"},
    
    # Kasserine Governorate (18)
    {"name_fr": "Kasserine", "name_ar": "القصرين", "name_en": "Kasserine",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Ennour", "name_ar": "النور", "name_en": "Ennour",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Fériana", "name_ar": "فريانة", "name_en": "Fériana",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Chrayaa-Machrek Chams", "name_ar": "الشرعاء-مشرق الشمس", "name_en": "Chrayaa-Machrek Chams",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Ezzouhour", "name_ar": "الزهور", "name_en": "Ezzouhour",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Sbeïtla", "name_ar": "سبيطلة", "name_en": "Sbeïtla",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Hassi El Ferid", "name_ar": "حاسي الفريد", "name_en": "Hassi El Ferid",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "El Ayoun", "name_ar": "العيون", "name_en": "El Ayoun",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Thala", "name_ar": "تالة", "name_en": "Thala",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Rakhmat", "name_ar": "رحمات", "name_en": "Rakhmat",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Bouzguem", "name_ar": "بوزقام", "name_en": "Bouzguem",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Aïn Khmaissia", "name_ar": "عين خميسية", "name_en": "Aïn Khmaissia",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Khmouda", "name_ar": "خمودة", "name_en": "Khmouda",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Jedelienne", "name_ar": "جدليان", "name_en": "Jedelienne",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Haïdra", "name_ar": "حيدرة", "name_en": "Haïdra",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Sbiba", "name_ar": "سبيبة", "name_en": "Sbiba",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Majel Bel Abbès", "name_ar": "مجال بلعباس", "name_en": "Majel Bel Abbès",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Thélepte", "name_ar": "تيليبت", "name_en": "Thélepte",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    {"name_fr": "Foussana", "name_ar": "فسانة", "name_en": "Foussana",
     "governorate_fr": "Gouvernorat de Kasserine", "governorate_ar": "ولاية القصرين", "governorate_en": "Kasserine Governorate"},
    
    # Mahdia Governorate (19)
    {"name_fr": "Mahdia", "name_ar": "المهدية", "name_en": "Mahdia",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Ksour Essef", "name_ar": "القصور السف", "name_en": "Ksour Essef",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Ouled Chamekh", "name_ar": "أولاد شامخ", "name_en": "Ouled Chamekh",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "El Jem", "name_ar": "الجم", "name_en": "El Jem",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Sidi Zid-Awled Moulahem", "name_ar": "سيدي زيد-أولاد مولاهم", "name_en": "Sidi Zid-Awled Moulahem",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Chebba", "name_ar": "الشابة", "name_en": "Chebba",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Zelba", "name_ar": "زليبة", "name_en": "Zelba",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Rejiche", "name_ar": "رجيش", "name_en": "Rejiche",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Sidi Alouane", "name_ar": "سيدي علوان", "name_en": "Sidi Alouane",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Kerker", "name_ar": "كركر", "name_en": "Kerker",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "El Bradâa", "name_ar": "البرادع", "name_en": "El Bradâa",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Melloulèche", "name_ar": "ملولش", "name_en": "Melloulèche",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Bou Merdes", "name_ar": "بو مرداس", "name_en": "Bou Merdes",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Hebira", "name_ar": "هبيرة", "name_en": "Hebira",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Essouassi", "name_ar": "السواسي", "name_en": "Essouassi",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Chorbane", "name_ar": "شربان", "name_en": "Chorbane",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Hkaima", "name_ar": "حكيمة", "name_en": "Hkaima",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    {"name_fr": "Bouhjar", "name_ar": "بوحر", "name_en": "Bouhjar",
     "governorate_fr": "Gouvernorat de Mahdia", "governorate_ar": "ولاية المهدية", "governorate_en": "Mahdia Governorate"},
    
    # Médenine Governorate (10)
    {"name_fr": "Médenine", "name_ar": "مدنين", "name_en": "Médenine",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Ben Gardane", "name_ar": "بنقردان", "name_en": "Ben Gardane",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Djerba - Houmt Souk", "name_ar": "جربة - حومة السوق", "name_en": "Djerba - Houmt Souk",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Zarzis", "name_ar": "جرجيس", "name_en": "Zarzis",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Djerba - Midoun", "name_ar": "جربة - ميدون", "name_en": "Djerba - Midoun",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Zarzis Nord", "name_ar": "جرجيس الشمالية", "name_en": "Zarzis Nord",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Djerba - Ajim", "name_ar": "جربة - أجيم", "name_en": "Djerba - Ajim",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Boughrara", "name_ar": "بوغرارة", "name_en": "Boughrara",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Sidi Makhlouf", "name_ar": "سيدي مخلوف", "name_en": "Sidi Makhlouf",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    {"name_fr": "Beni Khedache", "name_ar": "بني خداش", "name_en": "Beni Khedache",
     "governorate_fr": "Gouvernorat de Médenine", "governorate_ar": "ولاية مدنين", "governorate_en": "Médenine Governorate"},
    
    # Tataouine Governorate (7)
    {"name_fr": "Tataouine", "name_ar": "تطاوين", "name_en": "Tataouine",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Smâr", "name_ar": "صمار", "name_en": "Smâr",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Tataouine Sud", "name_ar": "تطاوين الجنوبية", "name_en": "Tataouine Sud",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Bir Lahmar", "name_ar": "بئر الأحمر", "name_en": "Bir Lahmar",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Ghomrassen", "name_ar": "غماسن", "name_en": "Ghomrassen",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Dehiba", "name_ar": "الذهيبة", "name_en": "Dehiba",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    {"name_fr": "Remada", "name_ar": "رمادة", "name_en": "Remada",
     "governorate_fr": "Gouvernorat de Tataouine", "governorate_ar": "ولاية تطاوين", "governorate_en": "Tataouine Governorate"},
    
    # Zaghouan Governorate (6)
    {"name_fr": "Zaghouan", "name_ar": "زغوان", "name_en": "Zaghouan",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "El Fahs", "name_ar": "الفحص", "name_en": "El Fahs",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "Saouaf", "name_ar": "السواف", "name_en": "Saouaf",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "Nadhour", "name_ar": "الناظور", "name_en": "Nadhour",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "Zriba", "name_ar": "الزريبة", "name_en": "Zriba",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "El Amaiem", "name_ar": "الأمعيم", "name_en": "El Amaiem",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "Bir Mcherga", "name_ar": "بئر مشارقة", "name_en": "Bir Mcherga",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    {"name_fr": "Djebel Oust", "name_ar": "جبل الوسط", "name_en": "Djebel Oust",
     "governorate_fr": "Gouvernorat de Zaghouan", "governorate_ar": "ولاية زغوان", "governorate_en": "Zaghouan Governorate"},
    
    # Siliana Governorate (11)
    {"name_fr": "Siliana", "name_ar": "سليانة", "name_en": "Siliana",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Sidi Morched", "name_ar": "سيدي مرشد", "name_en": "Sidi Morched",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Makthar", "name_ar": "مكثر", "name_en": "Makthar",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Bou Arada", "name_ar": "بو عرادة", "name_en": "Bou Arada",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Gaâfour", "name_ar": "القاعفور", "name_en": "Gaâfour",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Hbabsa", "name_ar": "حبابسة", "name_en": "Hbabsa",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "El Krib", "name_ar": "الكريب", "name_en": "El Krib",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Bargou", "name_ar": "برقو", "name_en": "Bargou",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Rouhia", "name_ar": "الروحية", "name_en": "Rouhia",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Kesra", "name_ar": "كسرى", "name_en": "Kesra",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "El Aroussa", "name_ar": "العروسة", "name_en": "El Aroussa",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    {"name_fr": "Sidi Bou Rouis", "name_ar": "سيدي بورويس", "name_en": "Sidi Bou Rouis",
     "governorate_fr": "Gouvernorat de Siliana", "governorate_ar": "ولاية سليانة", "governorate_en": "Siliana Governorate"},
    
    # Sidi Bouzid Governorate (12)
    {"name_fr": "Sidi Bouzid", "name_ar": "سيدي بوزيد", "name_en": "Sidi Bouzid",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Faiedh Bennour", "name_ar": "فايض بنور", "name_en": "Faiedh Bennour",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Souk Jedid", "name_ar": "سوق جديد", "name_en": "Souk Jedid",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Essaïda", "name_ar": "العصايدة", "name_en": "Essaïda",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Lessouda", "name_ar": "السودة", "name_en": "Lessouda",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Baten Ghzal", "name_ar": "بطن غزال", "name_en": "Baten Ghzal",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Meknassy", "name_ar": "مكنايسي", "name_en": "Meknassy",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Cebbala Ouled Asker", "name_ar": "سبالة أولاد عسكر", "name_en": "Cebbala Ouled Asker",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Menzel Bouzaiane", "name_ar": "منزل بوزيان", "name_en": "Menzel Bouzaiane",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Regueb", "name_ar": "الرقاب", "name_en": "Regueb",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Jilma", "name_ar": "جلمة", "name_en": "Jilma",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Mansoura", "name_ar": "المنصورة", "name_en": "Mansoura",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Sidi Ali Ben Aoun", "name_ar": "سيدي علي بن عون", "name_en": "Sidi Ali Ben Aoun",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Mezzouna", "name_ar": "مزونة", "name_en": "Mezzouna",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Rahal", "name_ar": "رحال", "name_en": "Rahal",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Bir El Hafey", "name_ar": "بئر الحفي", "name_en": "Bir El Hafey",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    {"name_fr": "Ouled Haffouz", "name_ar": "أولاد حفوز", "name_en": "Ouled Haffouz",
     "governorate_fr": "Gouvernorat de Sidi Bouzid", "governorate_ar": "ولاية سيدي بوزيد", "governorate_en": "Sidi Bouzid Governorate"},
    
    # Kébili Governorate (5)
    {"name_fr": "Kébili", "name_ar": "قبلي", "name_en": "Kébili",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Douz", "name_ar": "دوز", "name_en": "Douz",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Faouar", "name_ar": "فوار", "name_en": "Faouar",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Souk Lahad", "name_ar": "سوق الأحد", "name_en": "Souk Lahad",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Bechli-Blidet-Jerssin", "name_ar": "بشلي-بلدة-جرسين", "name_en": "Bechli-Blidet-Jerssin",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "El Golâa", "name_ar": "القلاوة", "name_en": "El Golâa",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Jemna", "name_ar": "جمنة", "name_en": "Jemna",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Bechri-Fatnassa", "name_ar": "بشري-فطناسة", "name_en": "Bechri-Fatnassa",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    {"name_fr": "Rjim Maatoug", "name_ar": "رجيم معتوق", "name_en": "Rjim Maatoug",
     "governorate_fr": "Gouvernorat de Kébili", "governorate_ar": "ولاية قبلي", "governorate_en": "Kébili Governorate"},
    
    # Tozeur Governorate (5)
    {"name_fr": "Tozeur", "name_ar": "توزر", "name_en": "Tozeur",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    {"name_fr": "Nefta", "name_ar": "نفطة", "name_en": "Nefta",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    {"name_fr": "Degache", "name_ar": "دقاش", "name_en": "Degache",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    {"name_fr": "El Hamma du Jérid", "name_ar": "الحامة الجريد", "name_en": "El Hamma du Jérid",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    {"name_fr": "Hazoua", "name_ar": "الحزوة", "name_en": "Hazoua",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    {"name_fr": "Tamerza", "name_ar": "تامرزة", "name_en": "Tamerza",
     "governorate_fr": "Gouvernorat de Tozeur", "governorate_ar": "ولاية توزر", "governorate_en": "Tozeur Governorate"},
    
    # Le Kef Governorate (12)
    {"name_fr": "Le Kef", "name_ar": "الكاف", "name_en": "Le Kef",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Tajerouine", "name_ar": "تاجروين", "name_en": "Tajerouine",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Dahmani", "name_ar": "الدهماني", "name_en": "Dahmani",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Le Sers", "name_ar": "السرس", "name_en": "Le Sers",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Jérissa", "name_ar": "جريصة", "name_en": "Jérissa",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Sakiet Sidi Youssef", "name_ar": "ساقية سيدي يوسف", "name_en": "Sakiet Sidi Youssef",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "El Ksour", "name_ar": "القصور", "name_en": "El Ksour",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "El Marja", "name_ar": "المرجة", "name_en": "El Marja",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Zaafrana-Dir Kef", "name_ar": "زعفرانة-دير الكاف", "name_en": "Zaafrana-Dir Kef",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Nebeur", "name_ar": "النبع", "name_en": "Nebeur",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Kalâat Khasba", "name_ar": "قلعة خصبة", "name_en": "Kalâat Khasba",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Touiref", "name_ar": "طويرف", "name_en": "Touiref",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Bohra", "name_ar": "بوهرة", "name_en": "Bohra",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Kalaat Senan", "name_ar": "قلعة سنان", "name_en": "Kalaat Senan",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
    {"name_fr": "Menzel Salem", "name_ar": "منزل سالم", "name_en": "Menzel Salem",
     "governorate_fr": "Gouvernorat du Kef", "governorate_ar": "ولاية الكاف", "governorate_en": "Kef Governorate"},
]   

    count = 0
    for mun_data in municipalities_data:
        # Check if municipality already exists (by French name since it's unique)
        existing = session.query(Municipality).filter_by(name_fr=mun_data["name_fr"]).first()
        if not existing:
            municipality = Municipality(**mun_data)
            session.add(municipality)
            count += 1
            if count % 50 == 0:  # Show progress every 50 municipalities
                print(f"  Added {count} municipalities...")
    
    session.commit()
    print(f"Seeded {count} municipalities (sample set)")
    print("Note: For all 350 municipalities, you would need to add the complete list")

def clear_existing_data(session):
    """Clear existing data from categories and municipalities tables"""
    print("Clearing existing data...")
    
    try:
        # Delete in order respecting foreign keys if any exist
        session.execute(text('DELETE FROM categories'))
        session.execute(text('DELETE FROM municipalities'))
        session.commit()
        print("Existing data cleared successfully")
    except Exception as e:
        session.rollback()
        print(f"Error clearing data: {e}")
        raise

def seed_master_resources(session):
    """Seed master resource list with Tunisian municipality context
    
    All prices in TND (Tunisian Dinar)
    Conversion used: 1 EUR ≈ 3.15 TND
    """
    print("Seeding master resources...")
    
    resources_data = [
        # Vehicles (prices in TND - Dinars Tunisiens)
        {
            "name": "Garbage Truck - 5 Tons",
            "name_fr": "Camion à ordures - 5 tonnes",
            "description": "Standard garbage collection truck for municipal waste",
            "description_fr": "Camion standard pour la collecte des ordures ménagères",
            "resource_type": "garbage_truck",
            "unit": "unit",
            "unit_cost": 141750,  # ≈ 45,000 EUR
            "depreciation_rate": 0.15,
            "is_depreciable": True,
            "estimated_lifetime_hours": 17520,  # 2 years
            "is_vehicle": True,
            "vehicle_capacity": "5 tons",
            "maintenance_interval_km": 10000
        },
        {
            "name": "Water Truck",
            "name_fr": "Camion d'eau",
            "description": "Tank truck for water distribution and street cleaning",
            "description_fr": "Camion-citerne pour la distribution d'eau et le nettoyage des rues",
            "resource_type": "garbage_truck",
            "unit": "unit",
            "unit_cost": 100800,  # ≈ 32,000 EUR
            "depreciation_rate": 0.15,
            "is_depreciable": True,
            "estimated_lifetime_hours": 17520,  # 2 years
            "is_vehicle": True,
            "vehicle_capacity": "3000 liters",
            "maintenance_interval_km": 12000
        },
        
        # Equipment (prices in TND)
        {
            "name": "Trash Cans/Bins",
            "name_fr": "Poubelles/Bacs",
            "description": "Metal or plastic waste collection bins for streets",
            "description_fr": "Bacs de collecte de déchets en métal ou plastique",
            "resource_type": "equipment",
            "unit": "piece",
            "unit_cost": 473,  # ≈ 150 EUR
            "depreciation_rate": 0.10,
            "is_depreciable": False,  # Consumable - once placed, considered used
            "estimated_lifetime_hours": 8760
        },
        {
            "name": "Brooms",
            "name_fr": "Balais",
            "description": "Street cleaning brooms",
            "description_fr": "Balais pour le nettoyage des rues",
            "resource_type": "equipment",
            "unit": "piece",
            "unit_cost": 47,  # ≈ 15 EUR
            "depreciation_rate": 0.20,
            "is_depreciable": True,
            "estimated_lifetime_hours": 2190  # 6 months of use
        },
        {
            "name": "Shovels",
            "name_fr": "Pelles",
            "description": "Shovels for waste collection and street cleaning",
            "description_fr": "Pelles pour la collecte des déchets et le nettoyage",
            "resource_type": "equipment",
            "unit": "piece",
            "unit_cost": 79,  # ≈ 25 EUR
            "depreciation_rate": 0.15,
            "is_depreciable": True,
            "estimated_lifetime_hours": 4380  # 1 year of use
        },
        {
            "name": "Wheelbarrows",
            "name_fr": "Brouettes",
            "description": "Wheelbarrows for transporting materials and waste",
            "description_fr": "Brouettes pour le transport de matériaux et de déchets",
            "resource_type": "equipment",
            "unit": "piece",
            "unit_cost": 252,  # ≈ 80 EUR
            "depreciation_rate": 0.12,
            "is_depreciable": True,
            "estimated_lifetime_hours": 8760  # 1 year of use
        },
        {
            "name": "Safety Vests",
            "name_fr": "Gilets de sécurité",
            "description": "Fluorescent safety vests for workers",
            "description_fr": "Gilets de sécurité réfléchissants pour les travailleurs",
            "resource_type": "equipment",
            "unit": "piece",
            "unit_cost": 63,  # ≈ 20 EUR
            "depreciation_rate": 0.30,
            "is_depreciable": True,
            "estimated_lifetime_hours": 2920  # ~8 months of use
        },
        {
            "name": "Protective Gloves",
            "name_fr": "Gants de protection",
            "description": "Work gloves for waste handling",
            "description_fr": "Gants de travail pour la manipulation des déchets",
            "resource_type": "equipment",
            "unit": "pair",
            "unit_cost": 25,  # ≈ 8 EUR
            "depreciation_rate": 0.40,
            "is_depreciable": False,  # Consumable - health/safety item
            "estimated_lifetime_hours": 200  # Single use essentially
        },
        {
            "name": "Face Masks",
            "name_fr": "Masques de protection",
            "description": "N95 or surgical masks for workers",
            "description_fr": "Masques N95 ou chirurgicaux pour les travailleurs",
            "resource_type": "equipment",
            "unit": "box",
            "unit_cost": 95,  # ≈ 30 EUR
            "depreciation_rate": 0.50,
            "is_depreciable": False,  # Consumable - single use items
            "estimated_lifetime_hours": 0
        },
        
        # Consumables (prices in TND per liter/pack/piece)
        {
            "name": "Fuel (Diesel)",
            "name_fr": "Carburant (Diesel)",
            "description": "Diesel fuel for trucks and equipment",
            "description_fr": "Carburant diesel pour les camions et équipements",
            "resource_type": "consumable",
            "unit": "liter",
            "unit_cost": 4.7,  # ≈ 1.5 EUR per liter
            "depreciation_rate": 0.0,
            "is_depreciable": False,
            "estimated_lifetime_hours": 0
        },
        {
            "name": "Detergent (Industrial)",
            "name_fr": "Détergent (Industriel)",
            "description": "Industrial-grade cleaning detergent",
            "description_fr": "Détergent de nettoyage de qualité industrielle",
            "resource_type": "consumable",
            "unit": "liter",
            "unit_cost": 25,  # ≈ 8 EUR per liter
            "depreciation_rate": 0.0,
            "is_depreciable": False,
            "estimated_lifetime_hours": 0
        },
        {
            "name": "Disinfectant",
            "name_fr": "Désinfectant",
            "description": "Disinfectant solution for sanitation",
            "description_fr": "Solution désinfectante pour l'assainissement",
            "resource_type": "consumable",
            "unit": "liter",
            "unit_cost": 38,  # ≈ 12 EUR per liter
            "depreciation_rate": 0.0,
            "is_depreciable": False,
            "estimated_lifetime_hours": 0
        },
        {
            "name": "Trash Bags",
            "name_fr": "Sacs à ordures",
            "description": "Heavy-duty trash bags for waste collection",
            "description_fr": "Sacs à ordures robustes pour la collecte des déchets",
            "resource_type": "consumable",
            "unit": "pack",
            "unit_cost": 79,  # ≈ 25 EUR per pack
            "depreciation_rate": 0.0,
            "is_depreciable": False,
            "estimated_lifetime_hours": 0
        },
        {
            "name": "Uniforms",
            "name_fr": "Uniformes",
            "description": "Worker uniforms for sanitation teams",
            "description_fr": "Uniformes pour les équipes d'assainissement",
            "resource_type": "consumable",
            "unit": "piece",
            "unit_cost": 142,  # ≈ 45 EUR per piece
            "depreciation_rate": 0.25,
            "is_depreciable": True,
            "estimated_lifetime_hours": 4380  # 1 year of use
        },
        {
            "name": "Engine Oil",
            "name_fr": "Huile moteur",
            "description": "Engine oil for vehicle maintenance",
            "description_fr": "Huile moteur pour l'entretien des véhicules",
            "resource_type": "consumable",
            "unit": "liter",
            "unit_cost": 19,  # ≈ 6 EUR per liter
            "depreciation_rate": 0.0,
            "is_depreciable": False,
            "estimated_lifetime_hours": 0
        },
            "unit_cost": 79,  # ≈ 25 EUR per pack
            "depreciation_rate": 0.0
        },
        {
            "name": "Uniforms",
            "name_fr": "Uniformes",
            "description": "Worker uniforms for sanitation teams",
            "description_fr": "Uniformes pour les équipes d'assainissement",
            "resource_type": "consumable",
            "unit": "piece",
            "unit_cost": 142,  # ≈ 45 EUR per piece
            "depreciation_rate": 0.25
        },
        {
            "name": "Engine Oil",
            "name_fr": "Huile moteur",
            "description": "Engine oil for vehicle maintenance",
            "description_fr": "Huile moteur pour l'entretien des véhicules",
            "resource_type": "consumable",
            "unit": "liter",
            "unit_cost": 19,  # ≈ 6 EUR per liter
            "depreciation_rate": 0.0
        },
    ]
    
    for resource_data in resources_data:
        existing = session.query(Resource).filter_by(name=resource_data['name']).first()
        if not existing:
            resource = Resource(**resource_data)
            session.add(resource)
    
    session.commit()
    print(f"✓ Master resources seeded ({session.query(Resource).count()} total)")


def seed_municipality_inventories(session):
    """Seed initial inventory for each municipality - ALL START AT 0"""
    print("Seeding municipality inventories (all at 0)...")
    
    municipalities = session.query(Municipality).all()
    resources = session.query(Resource).all()
    
    if not resources:
        print("⚠ No resources found, skipping inventory seeding")
        return
    
    # ALL municipalities start with 0 resources - mayor will set initial levels
    for municipality in municipalities:
        for resource in resources:
            # Check if inventory already exists
            existing = session.query(MunicipalityResourceInventory).filter_by(
                municipality_id=municipality.id,
                resource_id=resource.id
            ).first()
            
            if not existing:
                # Initialize with 0 quantity - mayor sets initial levels
                inventory = MunicipalityResourceInventory(
                    municipality_id=municipality.id,
                    resource_id=resource.id,
                    quantity_on_hand=0,
                    quantity_allocated=0,
                    quantity_available=0,
                    is_available=True
                )
                session.add(inventory)
    
    session.commit()
    print(f"✓ Municipality inventories seeded (all at 0 - mayor will set initial levels)")


def seed_category_resource_requirements(session):
    """Seed resource requirements for each incident category
    
    This defines which resources are needed for each type of incident,
    with default quantities that mayors can reference when allocating resources.
    """
    print("Seeding category resource requirements...")
    
    # Get all categories and resources
    categories = {c.key: c.id for c in session.query(Category).all()}
    resources = {r.name: r.id for r in session.query(Resource).all()}
    
    # Define resource requirements for each category
    # Format: (category_key, resource_name, default_quantity, is_required, notes)
    requirements_data = [
        # PARKS & GREEN SPACES - Damaged Park Bench
        ("damaged_park_bench", "Brooms", 2, True, "For cleaning around bench area"),
        ("damaged_park_bench", "Shovels", 1, True, "For bench repair/replacement"),
        ("damaged_park_bench", "Safety Vests", 2, True, "Worker safety"),
        ("damaged_park_bench", "Protective Gloves", 2, True, "Worker protection"),
        ("damaged_park_bench", "Trash Bags", 5, False, "Clean-up around area"),
        
        # PARKS & GREEN SPACES - Damaged Playground Equipment
        ("damaged_playground_equipment", "Safety Vests", 3, True, "Worker safety"),
        ("damaged_playground_equipment", "Protective Gloves", 3, True, "Worker protection"),
        ("damaged_playground_equipment", "Brooms", 2, True, "Area clean-up"),
        ("damaged_playground_equipment", "Wheelbarrows", 1, False, "Equipment transport"),
        
        # URBAN PLANNING - Pothole
        ("pothole", "Shovels", 3, True, "Asphalt work"),
        ("pothole", "Wheelbarrows", 2, True, "Material transport"),
        ("pothole", "Safety Vests", 3, True, "Worker safety on roads"),
        ("pothole", "Protective Gloves", 3, True, "Worker protection"),
        ("pothole", "Water Truck", 0.5, False, "Road cleaning if needed"),
        
        # URBAN PLANNING - Illegal Construction
        ("illegal_construction", "Safety Vests", 2, True, "Inspector safety"),
        ("illegal_construction", "Protective Gloves", 2, False, "If demolition needed"),
        
        # URBAN PLANNING - Building Collapse Risk
        ("building_collapse_risk", "Safety Vests", 4, True, "Inspector & worker safety"),
        ("building_collapse_risk", "Protective Gloves", 4, True, "Worker protection"),
        ("building_collapse_risk", "Brooms", 2, False, "Debris cleaning"),
        ("building_collapse_risk", "Shovels", 2, False, "Debris removal"),
        
        # SANITATION & HEALTH - Illegal Dumping
        ("illegal_dumping", "Garbage Truck - 5 Tons", 1, True, "Waste collection"),
        ("illegal_dumping", "Brooms", 4, True, "Area sweeping"),
        ("illegal_dumping", "Shovels", 3, True, "Waste removal"),
        ("illegal_dumping", "Trash Bags", 20, True, "Waste bagging"),
        ("illegal_dumping", "Safety Vests", 4, True, "Worker safety"),
        ("illegal_dumping", "Protective Gloves", 4, True, "Worker protection"),
        ("illegal_dumping", "Face Masks", 1, True, "Health protection (box)"),
        ("illegal_dumping", "Fuel (Diesel)", 30, True, "Truck fuel (liters)"),
        ("illegal_dumping", "Disinfectant", 5, False, "Area disinfection (liters)"),
        
        # SANITATION & HEALTH - Overflowing Trash Bin
        ("overflowing_trash_bin", "Garbage Truck - 5 Tons", 1, True, "Waste collection"),
        ("overflowing_trash_bin", "Brooms", 2, True, "Area cleaning"),
        ("overflowing_trash_bin", "Shovels", 1, True, "Cleanup"),
        ("overflowing_trash_bin", "Trash Bags", 10, True, "Extra waste bagging"),
        ("overflowing_trash_bin", "Safety Vests", 2, True, "Worker safety"),
        ("overflowing_trash_bin", "Protective Gloves", 2, True, "Worker protection"),
        ("overflowing_trash_bin", "Fuel (Diesel)", 15, True, "Truck fuel (liters)"),
        ("overflowing_trash_bin", "Detergent (Industrial)", 2, False, "Bin cleaning (liters)"),
        ("overflowing_trash_bin", "Trash Cans/Bins", 1, False, "Bin replacement if needed"),
        
        # SANITATION & HEALTH - Stray Animals
        ("stray_animals", "Safety Vests", 2, True, "Animal control worker safety"),
        ("stray_animals", "Protective Gloves", 2, True, "Worker protection"),
        ("stray_animals", "Fuel (Diesel)", 10, False, "Vehicle fuel if needed"),
        
        # SHARED SERVICES - Broken Streetlight
        ("broken_streetlight", "Safety Vests", 2, True, "Electrician safety"),
        ("broken_streetlight", "Protective Gloves", 2, True, "Electrician protection"),
        ("broken_streetlight", "Wheelbarrows", 1, False, "Equipment transport"),
        
        # SHARED SERVICES - Traffic Sign Missing
        ("traffic_sign_missing", "Shovels", 2, True, "Sign post installation"),
        ("traffic_sign_missing", "Safety Vests", 3, True, "Worker safety on roads"),
        ("traffic_sign_missing", "Protective Gloves", 3, True, "Worker protection"),
        ("traffic_sign_missing", "Wheelbarrows", 1, False, "Material transport"),
    ]
    
    added_count = 0
    for cat_key, resource_name, qty, required, notes in requirements_data:
        if cat_key not in categories:
            print(f"  Warning: Category '{cat_key}' not found, skipping...")
            continue
        
        if resource_name not in resources:
            print(f"  Warning: Resource '{resource_name}' not found, skipping...")
            continue
        
        # Check if requirement already exists
        existing = session.query(IncidentCategoryResourceRequirement).filter_by(
            category_id=categories[cat_key],
            resource_id=resources[resource_name]
        ).first()
        
        if not existing:
            requirement = IncidentCategoryResourceRequirement(
                category_id=categories[cat_key],
                resource_id=resources[resource_name],
                default_quantity=qty,
                is_required=required,
                notes=notes
            )
            session.add(requirement)
            added_count += 1
    
    session.commit()
    print(f"✓ Category resource requirements seeded ({added_count} requirements added)")


def main():
    """Main function to run seeding"""
    print("Starting database seeding...")
    
    session = SessionLocal()
    
    try:
        # Step 1: Clear existing data (commented out to preserve existing data)
        # clear_existing_data(session)
        
        # Step 2: Seed categories
        # seed_categories(session)
        
        # Step 3: Seed municipalities
        # seed_municipalities(session)
        
        # Step 4: Seed master resources
        seed_master_resources(session)
        
        # Step 5: Seed municipality inventories
        seed_municipality_inventories(session)
        
        # Step 6: Seed category resource requirements
        seed_category_resource_requirements(session)
        
        print("\n✅ Database seeding completed successfully!")
        print("Summary:")
        print(f"  - Resources: {session.query(Resource).count()} seeded")
        print(f"  - Municipality Inventories: {session.query(MunicipalityResourceInventory).count()} seeded")
        
    except Exception as e:
        session.rollback()
        print(f"\n❌ Error during seeding: {e}")
        import traceback
        traceback.print_exc()
        return 1
    finally:
        session.close()
    
    return 0

if __name__ == "__main__":
    exit(main())