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

# System messages translations
MESSAGES = {
    "invalid_base64": {
        "en": "Invalid base64 content for the image.",
        "fr": "Contenu base64 invalide pour l'image.",
        "ar": "محتوى base64 غير صالح للصورة."
    },
    "not_valid_image": {
        "en": "The provided file is not a valid image.",
        "fr": "Le fichier fourni n'est pas une image valide.",
        "ar": "الملف المقدم ليس صورة صالحة."
    },
    "unsupported_image_format": {
        "en": "Unsupported image format.",
        "fr": "Format d'image non pris en charge.",
        "ar": "تنسيق الصورة غير مدعوم."
    },
    "image_exceeds_max_size": {
        "en": "Image exceeds maximum permitted size.",
        "fr": "L'image dépasse la taille maximale autorisée.",
        "ar": "الصورة تتجاوز الحجم المسموح به."
    },
    "photo_payload_format": {
        "en": "Photo payloads must be objects or base64 strings.",
        "fr": "Les photos doivent être des objets ou des chaînes base64.",
        "ar": "يجب أن تكون حمولة الصور كائنات أو سلاسل base64."
    },
    "photo_entry_needs_data": {
        "en": "Each photo entry needs a data field.",
        "fr": "Chaque entrée photo doit contenir un champ data.",
        "ar": "كل إدخال صورة بحاجة إلى حقل data."
    },
    "failed_persist_photos": {
        "en": "Failed to process uploaded photos.",
        "fr": "Échec du traitement des photos téléchargées.",
        "ar": "فشل في معالجة الصور المرفوعة."
    },
    "municipality_not_found": {
        "en": "Municipality not found.",
        "fr": "Municipalité introuvable.",
        "ar": "البلدية غير موجودة."
    },
    "category_not_found_or_inactive": {
        "en": "Category not found or inactive.",
        "fr": "Catégorie introuvable ou inactive.",
        "ar": "الفئة غير موجودة أو غير نشطة."
    },
    "internal_server_error_saving_report": {
        "en": "Internal server error while saving report.",
        "fr": "Erreur interne du serveur lors de l'enregistrement du rapport.",
        "ar": "خطأ داخلي في الخادم أثناء حفظ التقرير."
    }
}


def get_message(key, locale='fr'):
    """Return localized system message for key"""
    try:
        return MESSAGES[key][locale]
    except KeyError:
        # Fallback to English or key
        return MESSAGES.get(key, {}).get('en', key)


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