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

from database import db
from models import Report, MunicipalityOfficial, IncidentResourceUsage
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
        
        return {
            "count": len(reports),
            "tasks": [self._report_to_task(r) for r in reports]
        }
    
    @staticmethod
    def _report_to_task(report):
        """Convert report to task format for workers"""
        return {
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
            "location": {
                "lat": report.latitude,
                "lng": report.longitude
            },
            "created_at": report.created_at.isoformat() if report.created_at else None,
            "assigned_at": report.updated_at.isoformat() if report.updated_at else None
        }


@blp.route('/tasks/<case_id>')
class WorkerTaskDetail(MethodView):
    """Get details of a specific task"""
    
    @jwt_required()
    def get(self, case_id):
        """Get task details including resource requirements"""
        official = _require_field_worker()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report:
            abort(404, message="Task not found")
        
        if report.assigned_to_official_id != official.id:
            abort(403, message="This task is not assigned to you")
        
        return {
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
            "resource_usage": self._get_resources_used(case_id),
            "created_at": report.created_at.isoformat() if report.created_at else None,
            "assigned_at": report.updated_at.isoformat() if report.updated_at else None
        }
    
    @staticmethod
    def _get_resources_used(case_id):
        """Get resources already used for this task"""
        usages = IncidentResourceUsage.query.filter_by(report_id=case_id).all()
        return [{
            "resource_id": usage.resource_id,
            "resource_name": usage.resource.name if usage.resource else "Unknown",
            "quantity_used": usage.quantity_used,
            "usage_date": usage.created_at.isoformat() if usage.created_at else None,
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
            "updated_at": report.updated_at.isoformat()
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
        
        # Add photos (append to existing)
        if 'photos' in data:
            if not report.photos:
                report.photos = []
            report.photos.extend(data['photos'])
        
        # Record resource usage
        if 'resources_used' in data:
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
                
                # Update inventory (return allocated quantity since work is done)
                # Only reduce quantity_allocated, NOT quantity_on_hand (it was already reduced at allocation)
                inventory.quantity_allocated -= quantity
                inventory.quantity_available = inventory.quantity_on_hand - inventory.quantity_allocated
                
                # Update usage record
                usage = IncidentResourceUsage.query.filter_by(
                    report_id=case_id,
                    resource_id=resource_id
                ).first()
                
                if usage:
                    # Update existing allocation with actual usage
                    usage.quantity_used = quantity
                    usage.notes = resource_use.get('notes', '')
                else:
                    # Create new usage record
                    usage = IncidentResourceUsage(
                        report_id=case_id,
                        resource_id=resource_id,
                        quantity_used=quantity,
                        allocated_by_official_id=official.id,
                        notes=resource_use.get('notes', '')
                    )
                    db.session.add(usage)
                
                # Deduct cost from department budget
                from models.department_budget import DepartmentBudget
                budget = DepartmentBudget.query.filter_by(
                    municipality_id=report.municipality_id,
                    fiscal_year=datetime.utcnow().year
                ).join(MunicipalityOfficial).filter(
                    MunicipalityOfficial.department_key == official.department_key
                ).first()
                
                if budget and cost:
                    budget.spent_budget += cost
        
        # Mark as resolved
        report.status = ReportStatus.RESOLVED
        report.resolved_by_official_id = official.id
        report.resolved_at = db.func.now()
        
        db.session.commit()
        
        return {
            "message": "Resolution submitted successfully",
            "case_id": report.case_id,
            "status": report.status.value,
            "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None
        }, 201
