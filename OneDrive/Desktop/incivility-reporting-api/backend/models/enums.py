# models/enums.py
from enum import Enum


class StrEnum(Enum):
    """
    Simple Enum base where:
    - value is the string stored in DB (via SQLAlchemy Enum)
    - str(enum) returns the string value
    """
    def __str__(self) -> str:  # useful for logging/serialization
        return str(self.value)


class DepartmentKey(StrEnum):
    # Must match translations.py ENUM_TRANSLATIONS["department"] keys
    PARKS_GREEN_SPACES = "parks_green_spaces"
    URBAN_PLANNING = "urban_planning"
    SANITATION_HEALTH = "sanitation_health"
    SHARED_SERVICES = "shared_services"


class OfficialRole(StrEnum):
    # Must match translations.py ENUM_TRANSLATIONS["role"] keys
    MAYOR = "mayor"
    DEPT_HEAD = "dept_head"
    FIELD_WORKER = "field_worker"


class ReportStatus(StrEnum):
    # Must match translations.py ENUM_TRANSLATIONS["status"] keys
    RECEIVED = "received"
    VALIDATED = "validated"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    ARCHIVED = "archived"


class ReportReporterType(StrEnum):
    # Must match translations.py ENUM_TRANSLATIONS["reporter_type"] keys
    CITIZEN = "citizen"
    OFFICIAL = "official"
    ANONYMOUS = "anonymous"


class PrivacyMode(StrEnum):
    # Must match translations.py ENUM_TRANSLATIONS["privacy_mode"] keys
    PUBLIC = "public"
    MUNICIPAL_ONLY = "municipal_only"
