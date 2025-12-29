"""
Translation dictionaries for enums and system messages
"""

ENUM_TRANSLATIONS = {
    "department": {
        "parks_green_spaces": {
            "ar": "الحدائق والمساحات الخضراء",
            "fr": "Parcs et Espaces Verts",
            "en": "Parks & Green Spaces"
        },
        "urban_planning": {
            "ar": "التخطيط الحضري",
            "fr": "Urbanisme",
            "en": "Urban Planning"
        },
        "sanitation_health": {
            "ar": "الصرف الصحي والصحة",
            "fr": "Assainissement et Santé",
            "en": "Sanitation & Health"
        },
        "shared_services": {
            "ar": "الخدمات المشتركة",
            "fr": "Services Partagés",
            "en": "Shared Services"
        }
    },
    "role": {
        "mayor": {
            "ar": "عمدة",
            "fr": "Maire",
            "en": "Mayor"
        },
        "dept_head": {
            "ar": "رئيس قسم",
            "fr": "Chef de Département",
            "en": "Department Head"
        },
        "field_worker": {
            "ar": "عامل ميداني",
            "fr": "Agent de Terrain",
            "en": "Field Worker"
        }
    },
    "status": {
        "received": {
            "ar": "تم الاستلام",
            "fr": "Reçu",
            "en": "Received"
        },
        "validated": {
            "ar": "تم التحقق",
            "fr": "Validé",
            "en": "Validated"
        },
        "assigned": {
            "ar": "تم التعيين",
            "fr": "Assigné",
            "en": "Assigned"
        },
        "in_progress": {
            "ar": "قيد التنفيذ",
            "fr": "En Cours",
            "en": "In Progress"
        },
        "resolved": {
            "ar": "تم الحل",
            "fr": "Résolu",
            "en": "Resolved"
        },
        "archived": {
            "ar": "مؤرشف",
            "fr": "Archivé",
            "en": "Archived"
        }
    },
    "reporter_type": {
        "citizen": {
            "ar": "مواطن",
            "fr": "Citoyen",
            "en": "Citizen"
        },
        "official": {
            "ar": "مسؤول",
            "fr": "Agent Municipal",
            "en": "Official"
        },
        "anonymous": {
            "ar": "مجهول",
            "fr": "Anonyme",
            "en": "Anonymous"
        }
    },
    "privacy_mode": {
        "public": {
            "ar": "عام",
            "fr": "Public",
            "en": "Public"
        },
        "municipal_only": {
            "ar": "البلدية فقط",
            "fr": "Municipal Seulement",
            "en": "Municipal Only"
        }
    }
}


def get_translation(enum_type, key, locale='fr'):
    """
    Get translation for an enum value
    
    Args:
        enum_type: Type of enum (department, role, status, etc.)
        key: The enum key (e.g., 'received', 'mayor')
        locale: Language code (ar, fr, en)
    
    Returns:
        Translated string or the key if not found
    """
    try:
        return ENUM_TRANSLATIONS[enum_type][key][locale]
    except KeyError:
        return key


def translate_enum_dict(enum_dict, locale='fr'):
    """
    Translate a dictionary of enum values
    
    Args:
        enum_dict: Dict with enum type as key and value as value
        locale: Language code
    
    Returns:
        Dictionary with translated values
    """
    result = {}
    for enum_type, value in enum_dict.items():
        if value:
            result[enum_type] = get_translation(enum_type, value, locale)
        else:
            result[enum_type] = None
    return result