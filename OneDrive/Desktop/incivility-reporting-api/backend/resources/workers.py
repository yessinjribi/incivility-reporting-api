# resources/workers.py
"""
Field worker endpoints for managing assigned tasks/reports.
Authorization: Only FIELD_WORKER role can access these endpoints.
"""

from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import and_
from sqlalchemy.orm.attributes import flag_modified
from datetime import datetime

from database import db
from utils.time import to_isoutc
from models import Report, MunicipalityOfficial, IncidentResourceUsage, Category
from models.enums import ReportStatus, OfficialRole


blp = Blueprint(
    'workers',
    __name__,
    url_prefix='/api/v1/workers',
    description='Field Worker Task Management'
)


def _require_field_worker():
    """Helper to check if user is a field worker"""
    identity = get_jwt_identity()
    official = MunicipalityOfficial.query.filter_by(id=identity).first()
    if not official or official.role != OfficialRole.FIELD_WORKER:
        abort(403, message="Only field workers can access this endpoint")
    return official


@blp.route('/tasks')
class WorkerTaskList(MethodView):
    """Get all tasks assigned to the current worker"""
    
    @jwt_required()
    def get(self):
        """List all reports assigned to current worker"""
        official = _require_field_worker()
        
        # Get all reports assigned to this worker
        reports = Report.query.filter_by(
            assigned_to_official_id=official.id
        ).all()
        
        # Diagnostic: print a summary of returned reports (case_id and number of photos)
        try:
            for r in reports:
                print(f"Worker tasks - report {r.case_id}: photos={len(r.photos or [])}, citizen_confirmations={len(r.citizen_confirmations or [])}")
        except Exception as e:
            print(f"Error logging report summaries: {e}")

        return {
            "count": len(reports),
            "tasks": [self._report_to_task(r) for r in reports]
        }
    
    @staticmethod
    def _report_to_task(report):
        """Convert report to task format for workers"""
        from flask import request

        def _abs_url(src):
            if not src:
                return ''
            if isinstance(src, str) and src.startswith('http'):
                return src
            base = (request.host_url or '').rstrip('/')
            src_str = src if isinstance(src, str) else (src.get('url') or '')
            if not src_str:
                return ''
            return f"{base}{src_str if src_str.startswith('/') else '/' + src_str}"

        photos = []
        for p in (report.photos or []):
            photos.append(_abs_url(p if isinstance(p, str) else p.get('url')))

        # Normalize citizen confirmation proof photos
        confirmations = []
        for c in (report.citizen_confirmations or []):
            cop = c.copy() if isinstance(c, dict) else {}
            if 'proof_photos' in cop and isinstance(cop['proof_photos'], list):
                cop['proof_photos'] = [_abs_url(p if isinstance(p, str) else p.get('url')) for p in cop['proof_photos']]
            confirmations.append(cop)

        return {
            "id": report.case_id,
            "case_id": report.case_id,
            "title": report.title,
            "description": report.description,
            "status": report.status.value,
            "latitude": report.latitude,
            "longitude": report.longitude,
            "severity": report.severity,
            "priority_score": report.priority_score,
            "category": {
                "id": report.category.id if report.category else None,
                "name": report.category.key if report.category else None
            },
            "photos": photos,
            "citizen_confirmations": confirmations,
            "created_at": to_isoutc(report.created_at) if report.created_at else None,
            "reported_at": to_isoutc(report.created_at) if report.created_at else None,
            "assigned_at": to_isoutc(report.assigned_at) if report.assigned_at else None
        }


@blp.route('/tasks/<case_id>')
class WorkerTaskDetail(MethodView):
    """Get details of a specific task"""
    
    @jwt_required()
    def get(self, case_id):
        """Get task details including resource requirements"""
        try:
            official = _require_field_worker()
            print(f"WorkerTaskDetail.get called for case_id={case_id} by official={official.id}")

            report = Report.query.filter_by(case_id=case_id).first()
            if not report:
                abort(404, message="Task not found")

            if report.assigned_to_official_id != official.id:
                abort(403, message="This task is not assigned to you")

            # Diagnostic log
            print(f"Preparing task detail for case_id={case_id}")
            rs_preview = getattr(report, 'resolution_submissions', None)
            print(f"Report basic: case_id={report.case_id} status={report.status} photos={report.photos} citizen_confirmations={report.citizen_confirmations} resolution_submissions={rs_preview}")
            # Extra debug: inspect types and sample values to catch malformed DB content
            try:
                print('type(report.photos)=', type(report.photos), 'sample_types=', [type(p) for p in (report.photos or [])][:10])
            except Exception as e:
                print('Error inspecting report.photos:', e)
            try:
                rs = getattr(report, 'resolution_submissions', []) or []
                print('resolution_submissions type=', type(rs), 'sample=', rs[:3])
            except Exception as e:
                print('Error inspecting resolution_submissions:', e)

            # Build the detail response; wrap in try/except to capture formatting errors
            resource_usage = None
            try:
                resource_usage = self._get_resources_used(case_id)
            except Exception as inner_e:
                print(f"Error fetching resource usage for {case_id}: {inner_e}")
                resource_usage = []

            detail = {
                "id": report.case_id,
                "case_id": report.case_id,
                "title": report.title,
                "description": report.description,
                "status": report.status.value,
                "latitude": report.latitude,
                "longitude": report.longitude,
                "severity": report.severity,
                "priority_score": report.priority_score,
                "reporter_type": report.reporter_type.value if report.reporter_type else None,
                "photos": report.photos or [],
                "citizen_confirmations": report.citizen_confirmations or [],
                "resolution_submissions": getattr(report, 'resolution_submissions', []) or [],
                "resource_usage": resource_usage,
                "created_at": to_isoutc(report.created_at) if report.created_at else None,
                "reported_at": to_isoutc(report.created_at) if report.created_at else None,
                "assigned_at": to_isoutc(report.assigned_at) if report.assigned_at else None
            }

            print(f"Detail prepared for {case_id}")
            return detail
        except Exception as e:
            import traceback
            tb = traceback.format_exc()
            print(f"Unhandled exception in WorkerTaskDetail.get for {case_id}: {e}\n{tb}")
            abort(500, message="Internal server error while preparing task details")
    
    @staticmethod
    def _get_resources_used(case_id):
        """Get resources already used for this task"""
        usages = IncidentResourceUsage.query.filter_by(report_id=case_id).all()
        return [{
            "resource_id": usage.resource_id,
            "resource_name": usage.resource.name if usage.resource else "Unknown",
            "quantity_used": usage.quantity_used,
            "usage_date": (to_isoutc(usage.created_at) if usage.created_at else None),
            "notes": usage.notes
        } for usage in usages]


@blp.route('/tasks/<case_id>/status')
class WorkerTaskStatus(MethodView):
    """Update task status"""
    
    @jwt_required()
    def patch(self, case_id):
        """Update task status (IN_PROGRESS, RESOLVED, etc.)"""
        official = _require_field_worker()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report:
            abort(404, message="Task not found")
        
        if report.assigned_to_official_id != official.id:
            abort(403, message="This task is not assigned to you")
        
        data = request.get_json()
        new_status = data.get('status')
        
        if not new_status:
            abort(400, message="Status is required")
        
        try:
            report.status = ReportStatus(new_status)
        except ValueError:
            abort(400, message=f"Invalid status: {new_status}")
        
        # If marking as resolved, record resolved_by and resolved_at
        if report.status == ReportStatus.RESOLVED:
            report.resolved_by_official_id = official.id
            report.resolved_at = db.func.now()
        
        db.session.commit()
        
        return {
            "message": "Task status updated",
            "case_id": report.case_id,
            "status": report.status.value,
            "updated_at": to_isoutc(report.updated_at)
        }


@blp.route('/tasks/<case_id>/resolution')
class WorkerResolution(MethodView):
    """Submit task resolution with photos and resource usage"""
    
    @jwt_required()
    def post(self, case_id):
        """Submit resolution details including photos and resources used"""
        official = _require_field_worker()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report:
            abort(404, message="Task not found")
        
        if report.assigned_to_official_id != official.id:
            abort(403, message="This task is not assigned to you")
        
        data = request.get_json()
        
        # Update report
        if 'description' in data:
            report.description = data['description']
        
        # Add photos (accept both 'photos' and 'completion_photos' payloads from frontend)
        submitted_photos = []
        photos_payload = data.get('photos') or data.get('completion_photos') or data.get('completionPhotos') or []
        if photos_payload:
            # Persist incoming base64 data URLs to storage (same as report creation)
            try:
                from services.storage import persist_report_photos
                stored_photos = persist_report_photos(photos_payload)
            except Exception as e:
                print(f"Warning: error persisting photos for resolution of {case_id}: {e}")
                # Fallback: coerce payload into simple url objects and store as-is
                stored_photos = []
                for p in photos_payload:
                    photo_obj = p if isinstance(p, dict) else { 'url': p }
                    photo_obj['type'] = 'resolution'
                    photo_obj['created_at'] = photo_obj.get('created_at') or to_isoutc(datetime.utcnow())
                    stored_photos.append(photo_obj)

            if not report.photos:
                report.photos = []
            for photo_obj in stored_photos:
                # Ensure metadata
                photo_obj['type'] = photo_obj.get('type', 'resolution')
                photo_obj['created_at'] = photo_obj.get('created_at') or to_isoutc(datetime.utcnow())
                # Attach resolution submission metadata directly on the photo so frontends can render comments
                photo_obj['resolution_submission'] = {
                    'worker_id': official.id,
                    'worker_name': official.full_name,
                    'comment': data.get('comment') or data.get('notes') or None,
                    'created_at': to_isoutc(datetime.utcnow())
                }
                # Backwards-compat shorthand
                photo_obj['worker_name'] = photo_obj['resolution_submission']['worker_name']
                photo_obj['comment'] = photo_obj['resolution_submission']['comment']
                photo_obj['resolution_created_at'] = photo_obj['resolution_submission']['created_at']

                report.photos.append(photo_obj)
                submitted_photos.append(photo_obj)

        # Record a resolution submission entry (worker comment + photos)
        submission = {
            'worker_id': official.id,
            'worker_name': official.full_name,
            'comment': data.get('comment') or data.get('notes') or None,
            'photos': submitted_photos,
            'created_at': to_isoutc(datetime.utcnow())
        }

        # Prefer model helper to add submission so flag_modified is handled consistently
        try:
            report.add_resolution_submission(submission['worker_id'], submission['worker_name'], submission['comment'], submission['photos'])
        except Exception as e:
            # Fallback if model doesn't support helper
            if hasattr(report, 'resolution_submissions'):
                if report.resolution_submissions is None:
                    report.resolution_submissions = []
                report.resolution_submissions.append(submission)
                flag_modified(report, 'resolution_submissions')
            else:
                print('Note: Report model has no resolution_submissions column; submission metadata embedded in photos')
        
        # Record resource usage
        total_actual_resource_cost = 0.0
        # default standard cost if category/budget logic is skipped
        standard_cost = 0.0
        if 'resources_used' in data:
            perform_inventory_adjust = report.status not in [ReportStatus.RESOLVED, ReportStatus.ARCHIVED]
            for resource_use in data['resources_used']:
                resource_id = resource_use.get('resource_id')
                quantity = resource_use.get('quantity_used')
                
                from models.resource import Resource
                from models.municipality_resource_inventory import MunicipalityResourceInventory
                
                # Get resource from master catalog
                resource = Resource.query.filter_by(id=resource_id).first()
                if not resource:
                    abort(404, message=f"Resource {resource_id} not found")
                
                # Get municipality inventory
                inventory = MunicipalityResourceInventory.query.filter_by(
                    municipality_id=report.municipality_id,
                    resource_id=resource_id
                ).first()
                
                if not inventory:
                    abort(404, message=f"Resource {resource_id} not found in municipality inventory")
                
                # Calculate cost
                cost = quantity * resource.unit_cost if resource.unit_cost else 0
                total_actual_resource_cost += cost
                
                # Update inventory adjustments only if this is the first resolution processing
                if perform_inventory_adjust:
                    # Reduce quantity_allocated (resources no longer reserved)
                    inventory.quantity_allocated = max(0, inventory.quantity_allocated - quantity)

                    # For depreciable resources, add back to quantity_on_hand (they're returned)
                    # For consumables, they're consumed so don't add back
                    if resource.is_depreciable:
                        inventory.quantity_on_hand = (inventory.quantity_on_hand or 0) + quantity

                    inventory.quantity_available = (inventory.quantity_on_hand or 0) - (inventory.quantity_allocated or 0)
                
                # Update usage record
                usage = IncidentResourceUsage.query.filter_by(
                    report_id=case_id,
                    resource_id=resource_id
                ).first()
                
                if usage:
                    usage.quantity_used = quantity
                    usage.cost = cost
                    usage.notes = resource_use.get('notes', '')
                else:
                    usage = IncidentResourceUsage(
                        report_id=case_id,
                        resource_id=resource_id,
                        quantity_used=quantity,
                        cost=cost,
                        allocated_by_official_id=official.id,
                        notes=resource_use.get('notes', '')
                    )
                    db.session.add(usage)
        
        # Only perform resolution accounting/returns if this is the first transition to RESOLVED
        if report.status not in [ReportStatus.RESOLVED, ReportStatus.ARCHIVED]:
            # Deduct predefined incident category budget from department budget
            from models.department_budget import DepartmentBudget

            budget = DepartmentBudget.query.filter_by(
                municipality_id=report.municipality_id,
                fiscal_year=datetime.utcnow().year
            ).join(MunicipalityOfficial).filter(
                MunicipalityOfficial.department_key == official.department_key
            ).first()

            # Get incident category standard cost from Category model
            standard_cost = 0.0
            if report.category_id:
                cat = Category.query.get(report.category_id)
                if cat:
                    standard_cost = cat.standard_resolution_cost or 0.0

            print(f"DEBUG WORKER: category found: {cat is not None if report.category_id else False}, standard_cost = {standard_cost}, budget found: {budget is not None}")

            if budget and standard_cost > 0:
                budget.spent_budget += standard_cost
                # Record department budget transaction, avoid duplicates
                try:
                    from models.department_budget_transaction import DepartmentBudgetTransaction
                    existing_tx = DepartmentBudgetTransaction.query.filter_by(
                        department_budget_id=budget.id,
                        municipality_id=report.municipality_id,
                        note=f"Incident {case_id} resolution - standard cost"
                    ).first()
                    if not existing_tx:
                        tx = DepartmentBudgetTransaction(
                            department_budget_id=budget.id,
                            municipality_id=report.municipality_id,
                            amount=-abs(standard_cost),
                            created_by_id=official.id,
                            note=f"Incident {case_id} resolution - standard cost"
                        )
                        db.session.add(tx)
                except Exception as e:
                    print(f"Warning: failed to log budget transaction: {e}")

            # Mark as resolved
            report.status = ReportStatus.RESOLVED
            report.resolved_by_official_id = official.id
            report.resolved_at = db.func.now()
        
        # Add status change to history
        report.add_status_change(
            from_status='in_progress',
            to_status='resolved',
            changed_by_official_id=str(official.id),
            role=official.role.value,
            notes=f"Resolved with standard cost: {standard_cost} TND"
        )
        flag_modified(report, 'status_history')
        
        db.session.commit()
        
        return {
            "message": "Resolution submitted successfully",
            "case_id": report.case_id,
            "status": report.status.value,
            "resolved_at": (to_isoutc(report.resolved_at) if report.resolved_at else None)
        }, 201


@blp.route('/stats')
class WorkerStats(MethodView):
    """Get statistics for the current worker"""
    
    @jwt_required()
    def get(self):
        """Get task statistics for current worker"""
        official = _require_field_worker()
        
        # Count tasks by status
        total_assigned = Report.query.filter_by(
            assigned_to_official_id=official.id
        ).count()
        
        assigned_count = Report.query.filter_by(
            assigned_to_official_id=official.id,
            status=ReportStatus.ASSIGNED
        ).count()
        
        in_progress_count = Report.query.filter_by(
            assigned_to_official_id=official.id,
            status=ReportStatus.IN_PROGRESS
        ).count()
        
        resolved_count = Report.query.filter_by(
            assigned_to_official_id=official.id,
            status=ReportStatus.RESOLVED
        ).count()
        
        archived_count = Report.query.filter_by(
            assigned_to_official_id=official.id,
            status=ReportStatus.ARCHIVED
        ).count()
        
        return {
            "total_assigned": total_assigned,
            "assigned_count": assigned_count,
            "in_progress_count": in_progress_count,
            "resolved_count": resolved_count,
            "archived_count": archived_count
        }
