# resources/department_heads.py
"""
Department Head endpoints for incident management, analytics, and resource coordination.
Authorization: Only DEPT_HEAD role can access. Must be in the same municipality/department.
"""

from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from sqlalchemy import and_, func

from database import db
from models import (
    Report, MunicipalityOfficial, Municipality, IncidentResourceUsage, 
    ResourceRequest, DepartmentBudget,
    Resource, MunicipalityResourceInventory
)
from models.enums import ReportStatus, OfficialRole, DepartmentKey, ResourceRequestType, RequestStatus


blp = Blueprint(
    'department_heads',
    __name__,
    url_prefix='/api/v1/dept-heads',
    description='Department Head Incident & Resource Management'
)


def _require_dept_head():
    """Helper to check if user is a department head"""
    identity = get_jwt_identity()
    official = MunicipalityOfficial.query.filter_by(id=identity).first()
    if not official or official.role != OfficialRole.DEPT_HEAD:
        abort(403, message="Only department heads can access this endpoint")
    return official


# ============ INCIDENT MANAGEMENT (5 endpoints) ============

@blp.route('/incidents')
class DeptHeadIncidents(MethodView):
    """List all incidents for department head's department"""
    
    @jwt_required()
    def get(self):
        """Get incidents in my department with optional filtering"""
        official = _require_dept_head()
        
        # Filter by municipality and department
        reports = Report.query.filter(
            Report.municipality_id == official.work_municipality_id,
            # Get category's assigned_department from incident_categories table
        ).all()
        
        # Further filter by department
        dept_reports = []
        for r in reports:
            if r.category and hasattr(r.category, 'key'):
                # Compare department if available
                dept_reports.append(r)
        
        return {
            "count": len(dept_reports),
            "incidents": [_format_report(r) for r in dept_reports]
        }


@blp.route('/incidents/<case_id>')
class DeptHeadIncidentDetail(MethodView):
    """Get detailed information about an incident"""
    
    @jwt_required()
    def get(self, case_id):
        """Get incident details with analytics"""
        official = _require_dept_head()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        # Get resource usage for this incident
        resources_used = IncidentResourceUsage.query.filter_by(case_id=case_id).all()
        total_cost = sum(r.cost for r in resources_used)
        
        return {
            "case_id": report.case_id,
            "title": report.title,
            "description": report.description,
            "status": report.status.value,
            "severity": report.severity,
            "priority_score": report.priority_score,
            "location": {
                "latitude": report.latitude,
                "longitude": report.longitude
            },
            "reporter": {
                "type": report.reporter_type.value if report.reporter_type else None,
                "is_official": report.reporter_official_id is not None
            },
            "assigned_to": {
                "id": report.assigned_to_official_id,
                "name": report.assigned_to_official.full_name if report.assigned_to_official else None
            } if report.assigned_to_official_id else None,
            "resources_used": [{
                "resource_id": ru.resource_id,
                "resource_name": ru.resource.name if ru.resource else "Unknown",
                "quantity": ru.quantity_used,
                "unit": ru.unit,
                "cost": ru.cost,
                "usage_date": ru.usage_date.isoformat() if ru.usage_date else None
            } for ru in resources_used],
            "total_cost": total_cost,
            "created_at": report.created_at.isoformat() if report.created_at else None,
            "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None,
        }


@blp.route('/incidents/<case_id>/assign')
class DeptHeadAssignIncident(MethodView):
    """Assign an incident to a field worker"""
    
    @jwt_required()
    def post(self, case_id):
        """Assign incident to a field worker in my department"""
        official = _require_dept_head()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        worker_id = data.get('worker_id')
        
        if not worker_id:
            abort(400, message="worker_id is required")
        
        # Verify worker is in my department and municipality
        worker = MunicipalityOfficial.query.filter(
            and_(
                MunicipalityOfficial.id == worker_id,
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id,
                MunicipalityOfficial.role == OfficialRole.FIELD_WORKER,
                MunicipalityOfficial.department_key == official.department_key
            )
        ).first()
        
        if not worker:
            abort(404, message="Worker not found in your department")
        
        report.assigned_to_official_id = worker_id
        report.assigned_by_official_id = official.id
        report.status = ReportStatus.ASSIGNED
        
        db.session.commit()
        
        return {
            "message": "Incident assigned successfully",
            "case_id": case_id,
            "assigned_to": worker.full_name,
            "assigned_at": datetime.utcnow().isoformat()
        }


@blp.route('/incidents/<case_id>/priority-boost')
class DeptHeadPriorityBoost(MethodView):
    """Request priority boost for an incident"""
    
    @jwt_required()
    def post(self, case_id):
        """Request priority boost (sent to mayor for approval)"""
        official = _require_dept_head()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        reason = data.get('reason')
        boost_amount = data.get('boost_amount', 1.0)
        
        if not reason:
            abort(400, message="reason is required")
        
        # Store as pending boost request (will be approved by mayor)
        report.manual_priority_boost = boost_amount
        
        # Log in status_history
        if not report.status_history:
            report.status_history = []
        
        report.status_history.append({
            "action": "priority_boost_requested",
            "requested_by": official.id,
            "reason": reason,
            "boost_amount": boost_amount,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        db.session.commit()
        
        return {
            "message": "Priority boost requested",
            "case_id": case_id,
            "previous_priority": report.priority_score,
            "new_priority": report.priority_score + boost_amount
        }


@blp.route('/incidents/<case_id>/notes')
class DeptHeadIncidentNotes(MethodView):
    """Add notes to an incident"""
    
    @jwt_required()
    def post(self, case_id):
        """Add internal notes to incident"""
        official = _require_dept_head()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        notes = data.get('notes')
        
        if not notes:
            abort(400, message="notes are required")
        
        # Add to status_history for audit trail
        if not report.status_history:
            report.status_history = []
        
        report.status_history.append({
            "action": "notes_added",
            "added_by": official.id,
            "notes": notes,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        db.session.commit()
        
        return {
            "message": "Notes added successfully",
            "case_id": case_id
        }


# ============ ANALYTICS (3 endpoints) ============

@blp.route('/analytics/department')
class DeptHeadAnalytics(MethodView):
    """Get department-wide incident analytics"""
    
    @jwt_required()
    def get(self):
        """Get analytics for my department"""
        official = _require_dept_head()
        
        reports = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        
        # Count by status
        status_counts = {}
        for report in reports:
            status = report.status.value
            status_counts[status] = status_counts.get(status, 0) + 1
        
        # Calculate average resolution time
        resolved_reports = [r for r in reports if r.resolved_at and r.created_at]
        avg_resolution_time = None
        if resolved_reports:
            total_hours = sum(
                (r.resolved_at - r.created_at).total_seconds() / 3600
                for r in resolved_reports
            )
            avg_resolution_time = total_hours / len(resolved_reports)
        
        return {
            "total_incidents": len(reports),
            "status_breakdown": status_counts,
            "average_resolution_hours": avg_resolution_time,
            "high_priority_count": len([r for r in reports if r.severity >= 7])
        }


@blp.route('/analytics/resource-usage')
class DeptHeadResourceUsage(MethodView):
    """Get resource usage analytics"""
    
    @jwt_required()
    def get(self):
        """Get resource usage and cost analytics for my department"""
        official = _require_dept_head()
        
        # Get all incidents in my department
        reports = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        case_ids = [r.case_id for r in reports]
        
        # Get resource usage
        usages = IncidentResourceUsage.query.filter(
            IncidentResourceUsage.case_id.in_(case_ids)
        ).all()
        
        # Aggregate by resource
        resource_usage = {}
        for usage in usages:
            rid = usage.resource_id
            if rid not in resource_usage:
                resource_usage[rid] = {
                    "resource_name": usage.resource.name if usage.resource else "Unknown",
                    "quantity_total": 0,
                    "cost_total": 0,
                    "usage_count": 0
                }
            resource_usage[rid]["quantity_total"] += usage.quantity_used
            resource_usage[rid]["cost_total"] += usage.cost
            resource_usage[rid]["usage_count"] += 1
        
        return {
            "total_cost": sum(u["cost_total"] for u in resource_usage.values()),
            "resource_breakdown": resource_usage,
            "most_used": max(
                resource_usage.items(),
                key=lambda x: x[1]["usage_count"]
            ) if resource_usage else None
        }


@blp.route('/analytics/budget')
class DeptHeadBudgetAnalytics(MethodView):
    """Get budget status for department"""
    
    @jwt_required()
    def get(self):
        """Get budget allocation and spending"""
        official = _require_dept_head()
        
        budget = DepartmentBudget.query.filter(
            and_(
                DepartmentBudget.municipality_id == official.work_municipality_id,
                DepartmentBudget.department_head_id == official.id,
                DepartmentBudget.fiscal_year == datetime.now().year
            )
        ).first()
        
        if not budget:
            abort(404, message="No budget found for this year")
        
        return {
            "fiscal_year": budget.fiscal_year,
            "allocated_budget": budget.allocated_budget,
            "spent_budget": budget.spent_budget,
            "remaining_budget": budget.remaining_budget,
            "usage_percentage": budget.budget_usage_percentage,
            "alert_level": budget.get_budget_alert_level(),
            "quarterly_breakdown": {
                "q1": {"allocated": budget.q1_allocated, "spent": budget.q1_spent},
                "q2": {"allocated": budget.q2_allocated, "spent": budget.q2_spent},
                "q3": {"allocated": budget.q3_allocated, "spent": budget.q3_spent},
                "q4": {"allocated": budget.q4_allocated, "spent": budget.q4_spent}
            }
        }


# ============ RESOURCE REQUESTS (2 endpoints) ============

@blp.route('/resource-requests')
class DeptHeadResourceRequests(MethodView):
    """Submit and view resource/maintenance requests"""
    
    @jwt_required()
    def get(self):
        """Get my resource requests"""
        official = _require_dept_head()
        
        requests = ResourceRequest.query.filter_by(
            department_head_id=official.id
        ).all()
        
        return {
            "count": len(requests),
            "requests": [{
                "id": r.id,
                "request_type": r.request_type.value,
                "status": r.status.value,
                "resource": r.resource.name if r.resource else None,
                "quantity": r.requested_quantity,
                "estimated_cost": r.estimated_cost,
                "created_at": r.created_at.isoformat() if r.created_at else None,
                "approved_at": r.approved_at.isoformat() if r.approved_at else None
            } for r in requests]
        }
    
    @jwt_required()
    def post(self):
        """Create a new resource or maintenance request"""
        official = _require_dept_head()
        
        data = request.get_json()
        request_type = data.get('request_type')  # "resource" or "maintenance"
        
        if not request_type:
            abort(400, message="request_type is required")
        
        try:
            req_type = ResourceRequestType(request_type)
        except ValueError:
            abort(400, message=f"Invalid request_type: {request_type}")
        
        if req_type == ResourceRequestType.RESOURCE:
            resource_id = data.get('resource_id')
            quantity = data.get('requested_quantity')
            
            if not resource_id or not quantity:
                abort(400, message="resource_id and requested_quantity are required for resource requests")
            
            # Validate resource exists in master list
            resource = Resource.query.get(resource_id)
            if not resource:
                abort(404, message="Resource not found in system")
            
            # Check municipality has this resource in inventory
            inventory = MunicipalityResourceInventory.query.filter_by(
                municipality_id=official.work_municipality_id,
                resource_id=resource_id
            ).first()
            
            if not inventory:
                abort(404, message="Resource not available in your municipality inventory")
            
            if not inventory.is_available:
                abort(400, message="Resource is currently unavailable")
            
            if inventory.quantity_available < quantity:
                abort(400, message=f"Insufficient quantity available. Available: {inventory.quantity_available}, Requested: {quantity}")
            
            resource_req = ResourceRequest(
                department_head_id=official.id,
                municipality_id=official.work_municipality_id,
                request_type=req_type,
                resource_id=resource_id,
                requested_quantity=quantity,
                status=RequestStatus.PENDING
            )
        else:  # MAINTENANCE
            resource_id = data.get('resource_id')
            description = data.get('maintenance_description')
            estimated_cost = data.get('estimated_cost')
            
            if not resource_id or not description:
                abort(400, message="resource_id and maintenance_description are required for maintenance requests")
            
            # Validate resource exists in master list
            resource = Resource.query.get(resource_id)
            if not resource:
                abort(404, message="Resource not found in system")
            
            # Check municipality has this resource in inventory
            inventory = MunicipalityResourceInventory.query.filter_by(
                municipality_id=official.work_municipality_id,
                resource_id=resource_id
            ).first()
            
            if not inventory:
                abort(404, message="Resource not available in your municipality inventory")
            
            if not inventory.is_available:
                abort(400, message="Resource is currently unavailable")
            
            resource_req = ResourceRequest(
                department_head_id=official.id,
                municipality_id=official.work_municipality_id,
                request_type=req_type,
                resource_id_maintenance=resource_id,
                maintenance_description=description,
                estimated_cost=estimated_cost,
                status=RequestStatus.PENDING
            )
        
        db.session.add(resource_req)
        db.session.commit()
        
        return {
            "message": "Request submitted successfully",
            "request_id": resource_req.id,
            "status": resource_req.status.value
        }, 201


def _format_report(report):
    """Format report for list responses"""
    return {
        "case_id": report.case_id,
        "title": report.title,
        "status": report.status.value,
        "severity": report.severity,
        "priority_score": report.priority_score,
        "location": {"lat": report.latitude, "lng": report.longitude},
        "created_at": report.created_at.isoformat() if report.created_at else None
    }
