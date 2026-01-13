from datetime import datetime
import hashlib
import uuid
from pathlib import Path
from dateutil import parser as date_parser

from flask import current_app, request
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import Blueprint, abort
from marshmallow import Schema, ValidationError, fields, validates_schema
from marshmallow.validate import Length, OneOf, Range
from sqlalchemy import or_
from sqlalchemy.orm import joinedload

from config import Config
from database import db
from models import (
    Category,
    Citizen,
    Municipality,
    Report,
    ReportReporterType
)
from models.enums import ReportStatus
from services.storage import persist_report_photos


blp = Blueprint(
    "reports",
    __name__,
    url_prefix="/api/v1/reports",
    description="Endpoints for citizen reporting"
)


class PhotoPayloadSchema(Schema):
    data = fields.Str(required=True, metadata={"description": "Base64-encoded image or data URI"})
    filename = fields.Str(required=False, allow_none=True)
    type = fields.Str(validate=OneOf(["report", "completion"]), load_default="report")


class ReportSubmitSchema(Schema):
    title = fields.Str(
        required=True,
        validate=Length(min=10, max=Config.MAX_TITLE_LENGTH)
    )
    description = fields.Str(
        required=True,
        validate=Length(min=50, max=Config.MAX_DESCRIPTION_LENGTH)
    )
    municipality_id = fields.UUID(required=True)
    category_id = fields.UUID(required=True)
    latitude = fields.Float(required=True, validate=Range(min=-90, max=90))
    longitude = fields.Float(required=True, validate=Range(min=-180, max=180))
    photos = fields.List(fields.Nested(PhotoPayloadSchema), load_default=list)
    is_anonymous = fields.Boolean(load_default=None)

    @validates_schema
    def validate_photo_limit(self, data, **kwargs):
        photos = data.get("photos", [])
        if len(photos) > Config.MAX_PHOTOS_PER_REPORT:
            raise ValidationError(
                f"No more than {Config.MAX_PHOTOS_PER_REPORT} photos are allowed",
                field_name="photos"
            )


class ReportResponseSchema(Schema):
    case_id = fields.String()
    status = fields.String()
    department = fields.String()
    category = fields.String()
    municipality = fields.String()
    priority_score = fields.Float()
    severity = fields.Integer()
    created_at = fields.DateTime()
    photos = fields.List(fields.Dict(), dump_only=True)
    title = fields.String()
    description = fields.String()
    latitude = fields.Float()
    longitude = fields.Float()
    reporter = fields.Dict()

class ReportListSchema(Schema):
    case_id = fields.String()
    title = fields.String()
    description = fields.String()
    photos = fields.List(fields.Dict(), dump_only=True)
    latitude = fields.Float()
    longitude = fields.Float()
    status = fields.String()
    municipality = fields.String()
    municipality_governorate = fields.String()
    category = fields.String()
    severity = fields.Integer()
    reported_at = fields.DateTime(attribute="created_at")
    updated_at = fields.DateTime()
    reporter = fields.Dict()


class OriginalReportSchema(Schema):
    case_id = fields.String()
    title = fields.String()
    description = fields.String()
    photos = fields.List(fields.Dict(), dump_only=True)
    latitude = fields.Float()
    longitude = fields.Float()
    status = fields.String()
    municipality = fields.String()
    municipality_governorate = fields.String()
    priority_score = fields.Float()
    category = fields.String()
    severity = fields.Integer()
    created_at = fields.DateTime()
    updated_at = fields.DateTime()
    reporter = fields.Dict()
    resolution_submissions = fields.List(fields.Dict(), dump_only=True)


class ConfirmationEntrySchema(Schema):
    validator_full_name = fields.String()
    proof_photos = fields.List(fields.Dict())
    created_at = fields.DateTime(allow_none=True)
    comment = fields.String(allow_none=True)
    description = fields.String(allow_none=True)


class ReportCompositeSchema(Schema):
    original_report = fields.Nested(OriginalReportSchema)
    confirmations = fields.List(fields.Nested(ConfirmationEntrySchema))


class HeatmapClusterSchema(Schema):
    latitude = fields.Float()
    longitude = fields.Float()
    count = fields.Integer()
    intensity = fields.Float()
    categories = fields.Dict()


class StatisticsSchema(Schema):
    total_reports = fields.Integer()
    resolved_count = fields.Integer()
    pending_count = fields.Integer()
    avg_resolution_time_hours = fields.Float(allow_none=True)
    top_categories = fields.List(fields.Dict())
    total_validations = fields.Integer()


class CitizenValidationSchema(Schema):
    case_id = fields.String()
    title = fields.String()
    description = fields.String()
    municipality = fields.String()
    category = fields.String()
    status = fields.String()
    created_at = fields.DateTime()
    validation_details = fields.Dict()


def _ensure_photo_collection(photos):
    collection = photos or []
    if len(collection) == 0:
        abort(400, message="At least one photo is required")
    if len(collection) > Config.MAX_PHOTOS_PER_REPORT:
        abort(400, message=f"No more than {Config.MAX_PHOTOS_PER_REPORT} photos are allowed")


class ReportConfirmationSchema(Schema):
    photos = fields.List(fields.Nested(PhotoPayloadSchema), required=True)
    description = fields.Str(validate=Length(max=Config.MAX_DESCRIPTION_LENGTH), allow_none=True)
    comment = fields.Str(required=False, allow_none=True)

    @validates_schema
    def validate_photos(self, data, **kwargs):
        _ensure_photo_collection(data.get("photos"))


def _build_case_id() -> str:
    now = datetime.utcnow()
    suffix = uuid.uuid4().hex[:6].upper()
    return f"TUN-{now.year}-{now.strftime('%m%d%H%M')}-{suffix}"


def _recency_factor(created_at: datetime) -> float:
    decay_hours = current_app.config.get("REPORT_RECENCY_DECAY_HOURS", 1.0)
    now = datetime.utcnow()
    hours_since = max((now - created_at).total_seconds() / 3600.0, 0.0)
    if decay_hours and decay_hours > 0:
        hours_since = hours_since / decay_hours
    return 1.0 / (hours_since + 1.0)


def _calculate_priority_score(report: Report) -> float:
    severity = getattr(report, "severity", current_app.config.get("REPORT_DEFAULT_SEVERITY", 3))
    severity_weight = current_app.config.get("REPORT_SEVERITY_WEIGHT", 1.0)
    recency_weight = current_app.config.get("REPORT_RECENCY_WEIGHT", 1.0)
    recency = _recency_factor(report.created_at)
    manual_boost = getattr(report, "manual_priority_boost", 0.0) or 0.0
    manual_boost_weight = current_app.config.get("REPORT_MANUAL_PRIORITY_BOOST_WEIGHT", 1.0)
    raw_score = (severity * severity_weight) + (recency * recency_weight)
    raw_score += manual_boost * manual_boost_weight
    return max(0.0, min(raw_score, 10.0))


def _parse_iso_string(iso_string):
    """Convert ISO 8601 string to datetime object, or return None if invalid"""
    if iso_string is None:
        return None
    if isinstance(iso_string, datetime):
        return iso_string
    if isinstance(iso_string, str):
        try:
            return date_parser.isoparse(iso_string)
        except (ValueError, TypeError):
            return None
    return None


def _serialize_report(report: Report, include_priority: bool = False, include_metadata: bool = False) -> dict:
    reporter_info = {
        "type": report.reporter_type.value,
        "name": report.reporter_citizen.full_name if report.reporter_citizen else None
    }
    base = {
        "case_id": report.case_id,
        "title": report.title,
        "description": report.description,
        "photos": report.photos,
        "latitude": report.latitude,
        "longitude": report.longitude,
        "status": report.status.value,
        "municipality": report.municipality.get_name(),
        "municipality_governorate": report.municipality.get_governorate(),
        "severity": report.severity,
        "created_at": report.created_at,
        "updated_at": report.updated_at,
        "reporter": reporter_info,
        "resolution_submissions": getattr(report, 'resolution_submissions', []) or []
    }
    base["category"] = report.category.key
    # Always include priority_score (may be None) so frontend can display it directly
    base["priority_score"] = getattr(report, "priority_score", None)
    if include_priority:
        base["department"] = report.category.department_key.value
    if include_metadata:
        try:
            # Sort confirmations by created_at in descending order (newest first)
            confirmations = report.citizen_confirmations or []
            
            # Sort by created_at timestamp descending - handle missing/invalid dates
            def safe_get_date(conf):
                date_str = conf.get("created_at", "")
                return date_str if date_str else "1900-01-01T00:00:00Z"
            
            sorted_confirmations = sorted(confirmations, key=safe_get_date, reverse=True)
            
            # Format confirmations to include only required fields
            formatted_confirmations = [
                {
                    "validator_full_name": conf.get("validator_full_name"),
                    "proof_photos": conf.get("proof_photos", []),
                    # Convert created_at to datetime when possible so marshmallow DateTime can serialize it
                    "created_at": _parse_iso_string(conf.get("created_at")),
                    "comment": conf.get("comment"),
                    "description": conf.get("description")
                }
                for conf in sorted_confirmations
            ]
            
            return {
                "original_report": base,
                "confirmations": formatted_confirmations
            }
        except Exception as e:
            print(f"Error serializing metadata: {e}")
            import traceback
            traceback.print_exc()
            # Return without metadata if there's an error
            return base
    return base


def _photo_upload_path() -> Path:
    return Path(current_app.config["PHOTO_UPLOAD_PATH"])


def _compute_photo_hash_from_file(photo: dict) -> str | None:
    path = photo.get("url")
    if not path:
        return None
    filename = Path(path).name
    candidate = _photo_upload_path() / filename
    if not candidate.exists():
        return None
    digest = hashlib.sha256(candidate.read_bytes()).hexdigest()
    photo["hash"] = digest
    return digest


def _existing_photo_hashes(report: Report) -> set[str]:
    hashes = set()
    for photo in (report.photos or []):
        # For confirmations, allow duplicates of original and validation photos
        # Only prevent duplicates against resolution photos
        if photo.get("type") in ("validation", "report"):
            continue
        digest = photo.get("hash") or _compute_photo_hash_from_file(photo)
        if digest:
            hashes.add(digest)
    return hashes


def _cleanup_stored_photos(stored_photos: list[dict]):
    base_path = _photo_upload_path()
    for photo in stored_photos:
        filename = photo.get("filename")
        if not filename:
            continue
        candidate = base_path / filename
        try:
            candidate.unlink(missing_ok=True)
        except TypeError:
            if candidate.exists():
                candidate.unlink()


def _prevent_duplicate_photos(report: Report, stored_photos: list[dict]):
    existing_hashes = _existing_photo_hashes(report)
    seen = set()
    for photo in stored_photos:
        digest = photo.get("hash")
        if not digest:
            continue
        if digest in existing_hashes or digest in seen:
            _cleanup_stored_photos(stored_photos)
            abort(400, message="A submitted photo was already uploaded for this report")
        seen.add(digest)


def _get_report_or_404(case_id: str) -> Report:
    print(f"Looking up report {case_id}")
    try:
        report = (
            Report.query.options(
                joinedload(Report.reporter_citizen),
                joinedload(Report.municipality),
                joinedload(Report.category)
            )
            .filter_by(case_id=case_id)
            .first()
        )
    except Exception as e:
        print(f"Error querying report {case_id}: {e}")
        import traceback
        traceback.print_exc()
        abort(500, message="Internal server error while fetching report")

    if not report:
        print(f"Report {case_id} not found")
        abort(404, message="Report not found")
    status_value = getattr(report.status, 'value', report.status)
    print(f"Found report {case_id}: status={status_value}")
    return report


def _get_authenticated_citizen() -> Citizen:
    identity = get_jwt_identity()
    if not identity:
        abort(401, message="Authentication required")
    citizen = Citizen.query.get(identity)
    if not citizen:
        abort(404, message="Citizen not found")
    return citizen


def _calculate_citizen_confirmation_priority(report: Report) -> float:
    base = _calculate_priority_score(report)
    boost_increment = current_app.config.get(
        "REPORT_CROWD_VALIDATION_BOOST_INCREMENT",
        Config.REPORT_CROWD_VALIDATION_BOOST_INCREMENT
    )
    confirmations = len(report.citizen_confirmations or [])
    boosted = base + (confirmations * boost_increment)
    return min(10.0, boosted)


def _coerce_to_bool(value) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in {"true", "1", "yes", "on"}
    if isinstance(value, (int, float)):
        return value != 0
    return False


@blp.route("")
class ReportsResource(MethodView):
    @jwt_required(optional=True)
    @blp.arguments(ReportSubmitSchema)
    @blp.response(201, ReportResponseSchema)
    def post(self, payload):
        from i18n_helper import get_locale
        from translations import get_message
        current_app.logger.info(f'Report submission attempt with locale: {get_locale()}, payload keys: {list(payload.keys())}')
        # Wrap the entire handler to ensure we return localized 500 messages on unexpected errors
        try:
            payload.pop("captcha_token", None)
            is_anonymous = _coerce_to_bool(payload.pop("is_anonymous", None))

            photos_payload = payload.pop("photos", [])

            municipality = Municipality.query.filter_by(id=str(payload["municipality_id"]))
            municipality = municipality.first()
            if not municipality:
                abort(404, message=get_message('municipality_not_found', get_locale()))

            category = Category.query.filter_by(id=str(payload["category_id"]))
            category = category.first()
            if not category or not category.active:
                abort(404, message=get_message('category_not_found_or_inactive', get_locale()))

            reporter_type = ReportReporterType.ANONYMOUS
            reporter_citizen = None

            if not is_anonymous:
                identity = get_jwt_identity()
                if identity:
                    reporter_citizen = Citizen.query.get(identity)
                    if reporter_citizen:
                        reporter_type = ReportReporterType.CITIZEN
            else:
                reporter_citizen = None

            try:
                stored_photos = persist_report_photos(photos_payload)
            except Exception as e:
                current_app.logger.exception('Failed to persist report photos')
                abort(500, message=get_message('failed_persist_photos', get_locale()))

            report = Report(
                case_id=_build_case_id(),
                title=payload["title"],
                description=payload["description"],
                municipality_id=municipality.id,
                category_id=category.id,
                latitude=payload["latitude"],
                longitude=payload["longitude"],
                reporter_type=reporter_type,
                reporter_citizen_id=reporter_citizen.id if reporter_citizen else None,
                severity=getattr(category, "severity_default", current_app.config.get("REPORT_DEFAULT_SEVERITY", 3)),
                photos=stored_photos or []
            )
            current_app.logger.info(f'Created report object: case_id={report.case_id}, severity={report.severity}')
            db.session.add(report)
            try:
                db.session.flush()
                report.priority_score = _calculate_priority_score(report)
                db.session.commit()
            except Exception as e:
                current_app.logger.exception('Database commit failed while creating report')
                db.session.rollback()
                abort(500, message=get_message('internal_server_error_saving_report', get_locale()))

            db.session.refresh(report)

            return _serialize_report(report, include_priority=True)
        except Exception as e:
            # Final safety net: log traceback and return localized internal error
            current_app.logger.exception('Unexpected error in ReportsResource.post')
            abort(500, message=get_message('internal_server_error_saving_report', get_locale()))

    @blp.response(200, ReportListSchema(many=True))
    def get(self):
        governorate = request.args.get("governorate")
        municipality_id = request.args.get("municipality_id")
        municipality_name = request.args.get("municipality")

        query = (
            Report.query.options(
                joinedload(Report.reporter_citizen),
                joinedload(Report.municipality)
            )
            .join(Municipality)
        )

        if governorate:
            pattern = f"%{governorate}%"
            query = query.filter(
                or_(
                    Municipality.governorate_fr.ilike(pattern),
                    Municipality.governorate_en.ilike(pattern),
                    Municipality.governorate_ar.ilike(pattern)
                )
            )

        if municipality_id:
            query = query.filter(Report.municipality_id == municipality_id)

        if municipality_name:
            pattern = f"%{municipality_name}%"
            query = query.filter(
                or_(
                    Municipality.name_fr.ilike(pattern),
                    Municipality.name_en.ilike(pattern),
                    Municipality.name_ar.ilike(pattern)
                )
            )

        reports = (
            query.options(
                joinedload(Report.reporter_citizen),
                joinedload(Report.municipality),
                joinedload(Report.category)
            )
            .order_by(Report.created_at.desc())
            .all()
        )
        return [_serialize_report(report) for report in reports]


@blp.route("/me")
class MyReportsResource(MethodView):
    @jwt_required()
    @blp.response(200, ReportListSchema(many=True))
    def get(self):
        identity = get_jwt_identity()
        reports = (
            Report.query.options(
                joinedload(Report.reporter_citizen),
                joinedload(Report.municipality),
                joinedload(Report.category)
            )
            .filter(Report.reporter_citizen_id == identity)
            .order_by(Report.created_at.desc())
            .all()
        )
        return [_serialize_report(report) for report in reports]


@blp.route("/<string:case_id>")
class ReportDetailResource(MethodView):
    @jwt_required(optional=True)
    @blp.response(200, ReportCompositeSchema)
    def get(self, case_id):
        try:
            report = _get_report_or_404(case_id)
            # Debug: print types and sample values for datetime-like fields
            try:
                print(f"report.created_at type={type(report.created_at)} value={report.created_at}")
                print(f"report.updated_at type={type(report.updated_at)} value={report.updated_at}")
                print(f"photos sample: {report.photos[:2] if report.photos else 'none'}")
                print(f"citizen_confirmations sample: {report.citizen_confirmations[:2] if report.citizen_confirmations else 'none'}")
            except Exception as e:
                print(f"Error while inspecting report fields: {e}")
            result = _serialize_report(report, include_priority=True, include_metadata=True)
            confirmations_count = len(result.get('confirmations', [])) if isinstance(result, dict) else 0
            print(f"Serialized report for {case_id}: confirmations count = {confirmations_count}")
            return result
        except Exception as e:
            print(f"Error in ReportDetailResource.get for {case_id}: {e}")
            import traceback
            traceback.print_exc()
            raise


@blp.route("/<string:case_id>/confirm")
class ReportConfirmationResource(MethodView):
    @jwt_required()
    @blp.arguments(ReportConfirmationSchema)
    @blp.response(200, ReportCompositeSchema)
    def post(self, payload, case_id):
        try:
            citizen = _get_authenticated_citizen()
            report = _get_report_or_404(case_id)
            
            print(f"Confirming report {case_id}: status={report.status}, reporter={report.reporter_citizen_id}, validator={citizen.id}")
            
            # Only allow validation of reports with RECEIVED status
            if report.status != ReportStatus.RECEIVED:
                print(f"Report status is {report.status}, not RECEIVED")
                abort(400, message="You can only validate reports that are in 'received' status")

            stored_photos = persist_report_photos(payload["photos"])
            _prevent_duplicate_photos(report, stored_photos)
            
            # Mark photos as validation type
            for photo in stored_photos:
                photo["type"] = "validation"
            
            report.photos = (report.photos or []) + stored_photos

            proof_photos = [
                {
                    "url": photo["url"],
                    "type": photo.get("type"),
                    "storage_provider": photo.get("storage_provider"),
                    "created_at": photo.get("created_at")
                }
                for photo in stored_photos
            ]
            previous_priority = report.priority_score
            try:
                report.add_citizen_confirmation(
                    citizen.id,
                    citizen.full_name,
                    proof_photos,
                    comment=payload.get("comment"),
                    description=payload.get("description"),
                    previous_priority=previous_priority,
                    new_priority=None
                )
            except ValueError as e:
                if "cannot validate their own reports" in str(e):
                    abort(400, message="You cannot validate your own reports")
                raise
            report.priority_score = _calculate_citizen_confirmation_priority(report)
            last_validation = report.citizen_confirmations[-1]
            last_validation["previous_priority"] = previous_priority
            last_validation["new_priority"] = report.priority_score
            db.session.commit()
            db.session.refresh(report)
            return _serialize_report(report, include_priority=True, include_metadata=True)
        except Exception as e:
            print(f"Error in ReportConfirmationResource.post: {e}")
            import traceback
            traceback.print_exc()
            db.session.rollback()
            raise


@blp.route("/<string:case_id>/resolve")
@blp.route("/heatmap")
class HeatmapResource(MethodView):
    @blp.response(200)
    def get(self):
        """Get heatmap data with geospatial clusters"""
        municipality_id = request.args.get("municipality_id")
        category_id = request.args.get("category_id")
        
        query = Report.query.filter(Report.status != ReportStatus.ARCHIVED)
        
        if municipality_id:
            query = query.filter(Report.municipality_id == municipality_id)
        
        if category_id:
            query = query.filter(Report.category_id == category_id)
        
        reports = query.all()
        
        # Group reports by proximity (simple grid-based clustering)
        # Using 0.01 degree grid (~1km at equator)
        grid_size = 0.01
        clusters = {}
        
        for report in reports:
            grid_x = round(report.latitude / grid_size) * grid_size
            grid_y = round(report.longitude / grid_size) * grid_size
            cluster_key = (grid_x, grid_y)
            
            if cluster_key not in clusters:
                clusters[cluster_key] = {
                    "latitude": grid_x,
                    "longitude": grid_y,
                    "count": 0,
                    "categories": {}
                }
            
            clusters[cluster_key]["count"] += 1
            category_key = report.category.key if report.category else "unknown"
            clusters[cluster_key]["categories"][category_key] = \
                clusters[cluster_key]["categories"].get(category_key, 0) + 1
        
        # Convert to list and calculate intensity (0-1 scale)
        max_count = max([c["count"] for c in clusters.values()], default=1)
        result = []
        for cluster in clusters.values():
            cluster["intensity"] = min(cluster["count"] / max_count, 1.0)
            result.append(cluster)
        
        return {"clusters": result, "total_reports": len(reports)}



@blp.route("/public/municipalities")
class PublicMunicipalitiesResource(MethodView):
    @blp.response(200)
    def get(self):
        """Get list of all municipalities for citizen registration"""
        try:
            municipalities = Municipality.query.all()
            result = []
            for mun in municipalities:
                result.append({
                    "id": mun.id,
                    "name_fr": mun.name_fr,
                    "name_en": mun.name_en,
                    "name_ar": mun.name_ar,
                    "governorate_fr": mun.governorate_fr,
                    "governorate_en": mun.governorate_en,
                    "governorate_ar": mun.governorate_ar
                })
            return result
        except Exception as e:
            print(f"Error fetching municipalities: {e}")
            return []


@blp.route("/public/categories")
class PublicCategoriesResource(MethodView):
    @blp.response(200)
    def get(self):
        """Get list of incident categories for the public wizard"""
        try:
            categories = (
                Category.query
                .filter(Category.active.is_(True))
                .order_by(Category.name_fr.asc())
                .all()
            )

            result = []
            for category in categories:
                result.append({
                    "id": category.id,
                    "key": category.key,
                    "department_key": category.department_key.value if category.department_key else None,
                    "severity_default": category.severity_default,
                    "name_fr": category.name_fr,
                    "name_en": category.name_en,
                    "name_ar": category.name_ar,
                    "description_fr": category.description_fr,
                    "description_en": category.description_en,
                    "description_ar": category.description_ar
                })

            return result
        except Exception as exc:
            print(f"Error fetching categories: {exc}")
            return []


@blp.route("/public/statuses")
class PublicStatusesResource(MethodView):
    @blp.response(200)
    def get(self):
        """Return list of report statuses with localized labels and optional color codes for UI"""
        try:
            from i18n_helper import get_locale, localize_enum

            # Default color mapping; can be moved to DB later
            color_map = {
                str(ReportStatus.RECEIVED): "#6B7280",    # gray
                str(ReportStatus.VALIDATED): "#3B82F6",   # blue
                str(ReportStatus.ASSIGNED): "#F97316",    # orange
                str(ReportStatus.IN_PROGRESS): "#F59E0B", # amber
                str(ReportStatus.RESOLVED): "#10B981",    # green
                str(ReportStatus.ARCHIVED): "#374151"     # dark gray
            }

            result = []
            # Include translations for fr/en/ar explicitly
            for status in ReportStatus:
                key = str(status)
                result.append({
                    "key": key,
                    "label_fr": localize_enum('status', key, 'fr'),
                    "label_en": localize_enum('status', key, 'en'),
                    "label_ar": localize_enum('status', key, 'ar'),
                    "color": color_map.get(key, "#6B7280")
                })

            return result
        except Exception as e:
            print(f"Error fetching statuses: {e}")
            return []


@blp.route("/public/stats")
class PublicStatsResource(MethodView):
    @blp.response(200)
    def get(self):
        """Get public statistics for landing page"""
        try:
            # Get statistics
            total_resolved = Report.query.filter(Report.status == ReportStatus.RESOLVED).count()
            total_citizens = Citizen.query.count()
            total_municipalities = Municipality.query.count()
            
            # Calculate average resolution time in days
            resolved_reports = Report.query.filter(
                Report.status == ReportStatus.RESOLVED,
                Report.resolved_at.isnot(None)
            ).all()
            
            avg_resolution_days = 0
            if resolved_reports:
                total_days = 0
                for report in resolved_reports:
                    if report.resolved_at and report.created_at:
                        days = (report.resolved_at - report.created_at).days
                        total_days += days
                avg_resolution_days = round(total_days / len(resolved_reports), 1)
            
            return {
                "stats": {
                    "incidents_resolved": total_resolved,
                    "active_citizens": total_citizens,
                    "partner_municipalities": total_municipalities,
                    "avg_resolution_days": avg_resolution_days
                }
            }
        except Exception as e:
            print(f"Error fetching stats: {e}")
            return {
                "stats": {
                    "incidents_resolved": 0,
                    "active_citizens": 0,
                    "partner_municipalities": 0,
                    "avg_resolution_days": 0
                }
            }


@blp.route("/statistics")
class StatisticsResource(MethodView):
    @blp.response(200)
    def get(self):
        """Get public statistics about reports"""
        municipality_id = request.args.get("municipality_id")
        
        query = Report.query
        
        if municipality_id:
            query = query.filter(Report.municipality_id == municipality_id)
        
        total_reports = query.count()
        resolved_count = query.filter(Report.status == ReportStatus.RESOLVED).count()
        pending_count = query.filter(Report.status.in_([
            ReportStatus.RECEIVED,
            ReportStatus.VALIDATED,
            ReportStatus.ASSIGNED,
            ReportStatus.IN_PROGRESS
        ])).count()
        
        # Calculate average resolution time
        resolved_reports = query.filter(
            Report.status == ReportStatus.RESOLVED,
            Report.resolved_at.isnot(None)
        ).all()
        
        avg_resolution_hours = None
        if resolved_reports:
            total_hours = 0
            for report in resolved_reports:
                if report.resolved_at and report.created_at:
                    hours = (report.resolved_at - report.created_at).total_seconds() / 3600
                    total_hours += hours
            avg_resolution_hours = total_hours / len(resolved_reports)
        
        # Get top categories
        category_stats = db.session.query(
            Category.key,
            db.func.count(Report.case_id).label("count")
        ).join(Report).group_by(Category.key).order_by(
            db.func.count(Report.case_id).desc()
        ).limit(5).all()
        
        top_categories = [
            {"category": cat[0], "count": cat[1]} for cat in category_stats
        ]
        
        # Get total validations
        total_validations = 0
        for report in query.all():
            total_validations += len(report.citizen_confirmations or [])
        
        return {
            "total_reports": total_reports,
            "resolved_count": resolved_count,
            "pending_count": pending_count,
            "avg_resolution_time_hours": avg_resolution_hours,
            "top_categories": top_categories,
            "total_validations": total_validations
        }


@blp.route("/citizen/stats")
class CitizenDashboardStatsResource(MethodView):
    @jwt_required()
    def get(self):
        """Return dashboard stats for the authenticated citizen"""
        try:
            citizen = _get_authenticated_citizen()
            citizen_filter = (Report.reporter_citizen_id == citizen.id)

            total_reports = Report.query.filter(citizen_filter).count()
            resolved_count = Report.query.filter(
                citizen_filter,
                Report.status == ReportStatus.RESOLVED
            ).count()
            validated_count = Report.query.filter(
                citizen_filter,
                Report.status == ReportStatus.VALIDATED
            ).count()
            in_progress_count = Report.query.filter(
                citizen_filter,
                Report.status.in_([
                    ReportStatus.ASSIGNED,
                    ReportStatus.IN_PROGRESS
                ])
            ).count()

            # Count comments made by this citizen: confirmations and resolution comments
            comments_count = 0
            try:
                all_reports = Report.query.all()
                for rpt in all_reports:
                    for res in (getattr(rpt, 'resolution_submissions', []) or []):
                        if res.get('citizen_id') == citizen.id and res.get('comment'):
                            comments_count += 1
                    for conf in (rpt.citizen_confirmations or []):
                        if conf.get('validator_citizen_id') == citizen.id and conf.get('comment'):
                            comments_count += 1
            except Exception:
                comments_count = 0

            return {
                "stats": {
                    "total_reports": total_reports,
                    "resolved": resolved_count,
                    "validated": validated_count,
                    "in_progress": in_progress_count,
                    "comments": comments_count
                }
            }
        except Exception as exc:
            print(f"Error fetching citizen dashboard stats: {exc}")
            return {
                "stats": {
                    "total_reports": 0,
                    "resolved": 0,
                    "validated": 0,
                    "in_progress": 0
                }
            }


@blp.route("/citizen/my-validations")
class CitizenValidationsResource(MethodView):
    @jwt_required()
    @blp.response(200, CitizenValidationSchema(many=True))
    def get(self):
        """Get all reports validated by authenticated citizen"""
        citizen = _get_authenticated_citizen()
        citizen_id = citizen.id
        citizen_name = citizen.full_name
        
        # Get all reports where this citizen has validated
        reports = Report.query.options(
            joinedload(Report.municipality),
            joinedload(Report.category)
        ).all()
        
        validated_reports = []
        for report in reports:
            confirmations = report.citizen_confirmations or []
            # Check if this citizen is in the confirmations list
            for confirmation in confirmations:
                if confirmation.get("validator_citizen_id") == citizen_id:
                    validation_details = {
                        "validator_name": confirmation.get("validator_full_name"),
                        "proof_photos": confirmation.get("proof_photos", []),
                        "comment": confirmation.get("comment"),
                        "validated_at": confirmation.get("created_at"),
                        "previous_priority": confirmation.get("previous_priority"),
                        "new_priority": confirmation.get("new_priority")
                    }
                    
                    validated_reports.append({
                        "case_id": report.case_id,
                        "title": report.title,
                        "description": report.description,
                        "municipality": report.municipality.get_name(),
                        "category": report.category.key if report.category else None,
                        "status": report.status.value,
                        "created_at": report.created_at,
                        "validation_details": validation_details
                    })
        
        return validated_reports


@blp.route("/citizen/my-comments")
class CitizenCommentsResource(MethodView):
    @jwt_required()
    def get(self):
        """Return comments made by the authenticated citizen (confirmations and resolution comments)"""
        try:
            citizen = _get_authenticated_citizen()
            citizen_id = citizen.id

            comments = []
            # Scan reports for comments authored by this citizen
            reports = Report.query.options(joinedload(Report.municipality), joinedload(Report.category)).all()
            for report in reports:
                # resolution submissions
                for res in (getattr(report, 'resolution_submissions', []) or []):
                    try:
                        if res.get('citizen_id') == citizen_id and res.get('comment'):
                            comments.append({
                                'case_id': report.case_id,
                                'title': report.title,
                                'comment': res.get('comment'),
                                'created_at': res.get('created_at') or res.get('createdAt') or report.resolved_at,
                                'type': 'resolution'
                            })
                    except Exception:
                        continue

                # citizen confirmations
                for conf in (report.citizen_confirmations or []):
                    try:
                        if conf.get('validator_citizen_id') == citizen_id and conf.get('comment'):
                            comments.append({
                                'case_id': report.case_id,
                                'title': report.title,
                                'comment': conf.get('comment'),
                                'created_at': conf.get('created_at') or conf.get('createdAt'),
                                'type': 'validation'
                            })
                    except Exception:
                        continue

            return comments
        except Exception as exc:
            print(f"Error fetching citizen comments: {exc}")
            return []
