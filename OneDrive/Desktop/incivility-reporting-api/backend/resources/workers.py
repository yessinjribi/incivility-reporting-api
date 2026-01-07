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
            "created_at": report.created_at.isoformat() if report.created_at else None,
            "reported_at": report.created_at.isoformat() if report.created_at else None,
            "assigned_at": report.assigned_at.isoformat() if report.assigned_at else None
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
            "resource_usage": self._get_resources_used(case_id),
            "created_at": report.created_at.isoformat() if report.created_at else None,
            "reported_at": report.created_at.isoformat() if report.created_at else None,
            "assigned_at": report.assigned_at.isoformat() if report.assigned_at else None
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
        total_actual_resource_cost = 0.0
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
                total_actual_resource_cost += cost
                
                # Update inventory: return depreciable resources to available stock
                # Reduce quantity_allocated (resources no longer reserved)
                inventory.quantity_allocated = max(0, inventory.quantity_allocated - quantity)
                
                # For depreciable resources, add back to quantity_on_hand (they're returned)
                # For consumables, they're consumed so don't add back
                if resource.is_depreciable:
                    inventory.quantity_on_hand += quantity
                
                inventory.quantity_available = inventory.quantity_on_hand - inventory.quantity_allocated
                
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
        
        # Deduct predefined incident category budget from department budget
        from models.department_budget import DepartmentBudget
        from models.incident_category import IncidentCategoryModel
        
        budget = DepartmentBudget.query.filter_by(
            municipality_id=report.municipality_id,
            fiscal_year=datetime.utcnow().year
        ).join(MunicipalityOfficial).filter(
            MunicipalityOfficial.department_key == official.department_key
        ).first()
        
        # Get incident category standard cost
        incident_category = IncidentCategoryModel.query.filter_by(id=report.category_id).first()
        standard_cost = incident_category.standard_resolution_cost if incident_category and incident_category.standard_resolution_cost else 0.0
        
        if budget and standard_cost > 0:
            budget.spent_budget += standard_cost
            # Record department budget transaction
            try:
                from models.department_budget_transaction import DepartmentBudgetTransaction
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
            "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None
        }, 201
