import os
import datetime
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class Config:
    """Base configuration with common settings"""
    
    # Flask
    PROPAGATE_EXCEPTIONS = True

    # Localization
    SUPPORTED_LANGUAGES = ("fr", "en", "ar")
    DEFAULT_LANGUAGE = os.getenv("DEFAULT_LANGUAGE", "fr")
    
    # API Documentation
    API_TITLE = "Public Incivility Management API"
    API_VERSION = "v1"
    OPENAPI_VERSION = "3.0.3"
    OPENAPI_URL_PREFIX = "/"
    OPENAPI_SWAGGER_UI_PATH = "/swagger-ui/"
    OPENAPI_SWAGGER_UI_URL = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"
    
    # Database
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = False
    
    # JWT
    ACCESS_TOKEN_LIFETIME_MINUTES = int(os.getenv("ACCESS_TOKEN_LIFETIME_MINUTES", "1440"))  # 24 hours for testing
    REFRESH_TOKEN_LIFETIME_DAYS = int(os.getenv("REFRESH_TOKEN_LIFETIME_DAYS", "30"))
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES = datetime.timedelta(minutes=ACCESS_TOKEN_LIFETIME_MINUTES)
    JWT_REFRESH_TOKEN_EXPIRES = datetime.timedelta(days=REFRESH_TOKEN_LIFETIME_DAYS)
    
    # Frontend
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    
    # Rate Limiting
    RATELIMIT_STORAGE_URL = os.getenv("RATELIMIT_STORAGE_URL", "memory://")
    RATELIMIT_STRATEGY = "fixed-window"
    RATELIMIT_HEADERS_ENABLED = True
    
    # Upload limits
    MAX_PHOTO_SIZE_MB = 5
    MAX_PHOTOS_PER_REPORT = 10
    ALLOWED_IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp'}

    # Local file storage helpers (used when no cloud storage configured)
    PHOTO_UPLOAD_PATH = os.getenv("PHOTO_UPLOAD_PATH", os.path.join(BASE_DIR, "uploads", "photos"))
    PHOTO_URL_BASE = os.getenv("PHOTO_URL_BASE", "/media/photos")
    PHOTO_STORAGE_PROVIDER = os.getenv("PHOTO_STORAGE_PROVIDER", "local")
    
    # Validation limits
    MAX_TITLE_LENGTH = 50
    MAX_DESCRIPTION_LENGTH = 500
    MIN_PASSWORD_LENGTH = 12
    # Verification codes valid for 48 hours by default
    EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES = 48 * 60
    
    # Report scoring
    REPORT_DEFAULT_SEVERITY = 3
    REPORT_SEVERITY_WEIGHT = 1.0
    REPORT_RECENCY_WEIGHT = 1.0
    REPORT_RECENCY_DECAY_HOURS = 1.0
    REPORT_MANUAL_PRIORITY_BOOST_WEIGHT = 1.0
    REPORT_CROWD_VALIDATION_BOOST_INCREMENT = float(os.getenv("REPORT_CROWD_VALIDATION_BOOST_INCREMENT", "0.6"))
    REPORT_RESOLUTION_PRIORITY_RESET = float(os.getenv("REPORT_RESOLUTION_PRIORITY_RESET", "0.0"))
    # Email verification
    SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY")
    SENDGRID_SENDER_EMAIL = os.getenv("SENDGRID_SENDER_EMAIL", "noreply@incivility-management.tn")
    EMAIL_VERIFICATION_ENDPOINT = os.getenv(
        "EMAIL_VERIFICATION_ENDPOINT",
        "http://localhost:5000/api/v1/auth/verify-email"
    )
    EMAIL_VERIFICATION_REDIRECT_URL = os.getenv(
        "EMAIL_VERIFICATION_REDIRECT_URL",
        "https://app.incivility.tn/verification-complete"
    )
    EMAIL_VERIFICATION_CODE_LENGTH = int(os.getenv("EMAIL_VERIFICATION_CODE_LENGTH", "6"))
    
    # CAPTCHA
    CAPTCHA_PROVIDER = os.getenv("CAPTCHA_PROVIDER", "hcaptcha").lower()
    HCAPTCHA_SECRET_KEY = os.getenv("HCAPTCHA_SECRET_KEY")
    HCAPTCHA_VERIFY_URL = "https://hcaptcha.com/siteverify"
    RECAPTCHA_SECRET_KEY = os.getenv("RECAPTCHA_SECRET_KEY")
    RECAPTCHA_VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify"
    
    # Email (to be configured later)
    SMTP_SERVER = os.getenv("SMTP_SERVER")
    SMTP_PORT = os.getenv("SMTP_PORT", 587)
    SMTP_USERNAME = os.getenv("SMTP_USERNAME")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
    FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@incivility-management.tn")


class DevelopmentConfig(Config):
    """Development environment configuration"""
    
    DEBUG = True
    TESTING = False
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:Yessin7*2@localhost:5432/incivility_reports_dev"
    )
    SQLALCHEMY_ECHO = True  # Log SQL queries in development


class TestingConfig(Config):
    """Testing environment configuration"""
    
    DEBUG = False
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "test-secret-key-do-not-use-in-production"
    
    # Disable rate limiting in tests
    RATELIMIT_ENABLED = False


class ProductionConfig(Config):
    """Production environment configuration"""
    
    DEBUG = False
    TESTING = False
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL")
    
    # Stricter settings for production
    SQLALCHEMY_ECHO = False
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    
    # Production rate limits (can be overridden)
    RATELIMIT_ANONYMOUS = "100 per 15 minutes"
    RATELIMIT_AUTHENTICATED = "500 per 15 minutes"


# Configuration dictionary
config = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
    "default": DevelopmentConfig
}


def get_config(config_name=None):
    """Get configuration object by name"""
    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development")
    return config.get(config_name, DevelopmentConfig)