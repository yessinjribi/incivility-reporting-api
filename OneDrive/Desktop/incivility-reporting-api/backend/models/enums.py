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
    SUPER_ADMIN = "super_admin"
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


class IncidentCategory(StrEnum):
    """Incident types with predefined resource requirements"""
    POTHOLE = "pothole"
    GRAFFITI = "graffiti"
    FLOODING = "flooding"
    DAMAGED_INFRASTRUCTURE = "damaged_infrastructure"
    ILLEGAL_DUMPING = "illegal_dumping"
    STREET_CLEANING = "street_cleaning"
    STREET_LIGHTING = "street_lighting"
    WATER_SUPPLY = "water_supply"


class ResourceType(StrEnum):
    """Types of resources in municipal inventory"""
    GARBAGE_TRUCK = "garbage_truck"
    EQUIPMENT = "equipment"
    CONSUMABLE = "consumable"


class ResourceRequestType(StrEnum):
    """Type of request from department heads"""
    RESOURCE = "resource"
    MAINTENANCE = "maintenance"
    BUDGET = "budget"


class RequestStatus(StrEnum):
    """Status of resource/maintenance requests"""
    PENDING = "pending"
    APPROVED = "approved"
    DENIED = "denied"


