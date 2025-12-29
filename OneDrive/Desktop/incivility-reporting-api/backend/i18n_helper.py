"""
Internationalization helper functions
"""
from flask import request
from translations import get_translation


def get_locale():
    """
    Get the locale from request headers
    Supports: Accept-Language header or ?lang=ar query parameter
    
    Returns:
        str: Language code (ar, fr, en), defaults to 'fr'
    """
    # Check query parameter first
    lang = request.args.get('lang')
    if lang in ['ar', 'fr', 'en']:
        return lang
    
    # Check Accept-Language header
    accept_language = request.headers.get('Accept-Language', '')
    
    if 'ar' in accept_language.lower():
        return 'ar'
    elif 'en' in accept_language.lower():
        return 'en'
    
    return 'fr'  # Default to French


def localize_model(model, locale=None):
    """
    Add localized fields to a model instance for API response
    
    Args:
        model: SQLAlchemy model instance (Municipality or Category)
        locale: Language code, if None will get from request
    
    Returns:
        dict: Model data with localized fields
    """
    if locale is None:
        locale = get_locale()
    
    data = {}
    
    # Handle Municipality
    if hasattr(model, 'get_name'):
        data['name'] = model.get_name(locale)
    
    if hasattr(model, 'get_governorate'):
        data['governorate'] = model.get_governorate(locale)
    
    # Handle Category
    if hasattr(model, 'get_description'):
        data['description'] = model.get_description(locale)
    
    return data


def localize_enum(enum_type, value, locale=None):
    """
    Get localized enum value
    
    Args:
        enum_type: Type of enum (status, role, department, etc.)
        value: Enum value or Enum object
        locale: Language code
    
    Returns:
        str: Translated enum value
    """
    if locale is None:
        locale = get_locale()
    
    # Handle Enum objects
    if hasattr(value, 'value'):
        value = value.value
    
    return get_translation(enum_type, value, locale)


def localize_report_response(report_dict, locale=None):
    """
    Localize a report dictionary for API response
    
    Args:
        report_dict: Dictionary containing report data
        locale: Language code
    
    Returns:
        dict: Localized report data
    """
    if locale is None:
        locale = get_locale()
    
    # Translate status
    if 'status' in report_dict:
        report_dict['status_translated'] = localize_enum('status', report_dict['status'], locale)
    
    # Translate reporter_type
    if 'reporter_type' in report_dict:
        report_dict['reporter_type_translated'] = localize_enum('reporter_type', report_dict['reporter_type'], locale)
    
    # Translate privacy_mode
    if 'privacy_mode' in report_dict and report_dict['privacy_mode']:
        report_dict['privacy_mode_translated'] = localize_enum('privacy_mode', report_dict['privacy_mode'], locale)
    
    return report_dict