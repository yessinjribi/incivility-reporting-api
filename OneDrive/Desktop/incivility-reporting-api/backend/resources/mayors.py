# resources/mayors.py
"""
Mayor endpoints for municipality-wide oversight, budget management, and resource allocation.
Authorization: Only MAYOR role can access. Must have authority over the municipality.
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
    ResourceRequest, DepartmentBudget, MunicipalResource, ResourceAllocation,
    IncidentCategoryModel
)
from models.enums import ReportStatus, OfficialRole, RequestStatus, DepartmentKey


blp = Blueprint(
    'mayors',
    __name__,
    url_prefix='/api/v1/mayors',
    description='Mayor Municipality Management & Oversight'
)


def _require_mayor():
    """Helper to check if user is a mayor"""
    identity = get_jwt_identity()
    official = MunicipalityOfficial.query.filter_by(id=identity).first()
    if not official or official.role != OfficialRole.MAYOR:
        abort(403, message="Only mayors can access this endpoint")
    return official


# ============ DASHBOARD & OVERVIEW (2 endpoints) ============

@blp.route('/dashboard')
class MayorDashboard(MethodView):
    """Get municipality-wide dashboard overview"""
    
    @jwt_required()
    def get(self):
        """Get dashboard metrics for the municipality"""
        official = _require_mayor()
        
        reports = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        
        # Get budget info
        budgets = DepartmentBudget.query.filter(
            DepartmentBudget.municipality_id == official.work_municipality_id
        ).all()
        
        total_budget = sum(b.allocated_budget for b in budgets)
        total_spent = sum(b.spent_budget for b in budgets)
        
        return {
            "municipality": {
                "id": official.work_municipality_id,
                "name": official.home_municipality.name_en if official.home_municipality else "Unknown"
            },
            "incidents": {
                "total": len(reports),
                "received": len([r for r in reports if r.status == ReportStatus.RECEIVED]),
                "in_progress": len([r for r in reports if r.status == ReportStatus.IN_PROGRESS]),
                "resolved": len([r for r in reports if r.status == ReportStatus.RESOLVED]),
                "high_priority": len([r for r in reports if r.severity >= 8])
            },
            "budget": {
                "total_allocated": total_budget,
                "total_spent": total_spent,
                "remaining": total_budget - total_spent,
                "usage_percentage": (total_spent / total_budget * 100) if total_budget > 0 else 0,
                "alert_level": "critical" if (total_spent / total_budget > 0.9) else "warning" if (total_spent / total_budget > 0.75) else "normal"
            },
            "last_updated": datetime.utcnow().isoformat()
        }


@blp.route('/overview')
class MayorOverview(MethodView):
    """Get detailed municipality overview"""
    
    @jwt_required()
    def get(self):
        """Get comprehensive municipality overview"""
        official = _require_mayor()
        
        reports = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        
        # Department head summary
        dept_heads = MunicipalityOfficial.query.filter(
            and_(
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id,
                MunicipalityOfficial.role == OfficialRole.DEPT_HEAD
            )
        ).all()
        
        dept_summary = []
        for dh in dept_heads:
            dh_reports = [r for r in reports if hasattr(r.category, 'key')]  # Filter by department later
            dept_summary.append({
                "department_head": dh.full_name,
                "department": dh.department_key.value if dh.department_key else "Unknown",
                "incidents_managed": len(dh_reports),
                "workers_count": MunicipalityOfficial.query.filter(
                    and_(
                        MunicipalityOfficial.work_municipality_id == official.work_municipality_id,
                        MunicipalityOfficial.role == OfficialRole.FIELD_WORKER,
                        MunicipalityOfficial.department_key == dh.department_key
                    )
                ).count()
            })
        
        return {
            "municipality_id": official.work_municipality_id,
            "total_incidents": len(reports),
            "active_incidents": len([r for r in reports if r.status != ReportStatus.RESOLVED]),
            "department_summary": dept_summary,
            "total_staff": MunicipalityOfficial.query.filter(
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id
            ).count()
        }


# ============ INCIDENT MANAGEMENT (3 endpoints) ============

@blp.route('/incidents')
class MayorIncidents(MethodView):
    """List and filter all incidents in municipality"""
    
    @jwt_required()
    def get(self):
        """Get all incidents with filtering"""
        official = _require_mayor()
        
        status_filter = request.args.get('status')
        severity_min = request.args.get('severity_min', type=int)
        
        query = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        )
        
        if status_filter:
            try:
                status = ReportStatus(status_filter)
                query = query.filter_by(status=status)
            except ValueError:
                abort(400, message=f"Invalid status: {status_filter}")
        
        if severity_min:
            query = query.filter(Report.severity >= severity_min)
        
        reports = query.all()
        
        return {
            "count": len(reports),
            "incidents": [{
                "case_id": r.case_id,
                "title": r.title,
                "status": r.status.value,
                "severity": r.severity,
                "priority_score": r.priority_score,
                "assigned_to": r.assigned_to_official.full_name if r.assigned_to_official else "Unassigned",
                "created_at": r.created_at.isoformat() if r.created_at else None
            } for r in reports]
        }


@blp.route('/incidents/<case_id>/priority')
class MayorIncidentPriority(MethodView):
    """Approve or adjust incident priority"""
    
    @jwt_required()
    def patch(self, case_id):
        """Approve priority boost or manually set priority"""
        official = _require_mayor()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        action = data.get('action')  # "approve_boost" or "set_priority"
        
        if action == "approve_boost":
            boost_amount = data.get('boost_amount', 1.0)
            report.manual_priority_boost = boost_amount
            message = f"Priority boost approved (+{boost_amount})"
        elif action == "set_priority":
            new_priority = data.get('priority_score')
            if new_priority is None:
                abort(400, message="priority_score is required")
            report.priority_score = new_priority
            message = f"Priority manually set to {new_priority}"
        else:
            abort(400, message="action must be 'approve_boost' or 'set_priority'")
        
        db.session.commit()
        
        return {
            "message": message,
            "case_id": case_id,
            "new_priority_score": report.priority_score
        }


@blp.route('/incidents/<case_id>/reassign')
class MayorReassignIncident(MethodView):
    """Reassign incident to different department head/worker"""
    
    @jwt_required()
    def post(self, case_id):
        """Reassign incident to another official"""
        official = _require_mayor()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        new_official_id = data.get('official_id')
        
        if not new_official_id:
            abort(400, message="official_id is required")
        
        new_official = MunicipalityOfficial.query.filter(
            and_(
                MunicipalityOfficial.id == new_official_id,
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id
            )
        ).first()
        
        if not new_official:
            abort(404, message="Official not found in this municipality")
        
        old_official = report.assigned_to_official.full_name if report.assigned_to_official else "Unassigned"
        report.assigned_to_official_id = new_official_id
        report.assigned_by_official_id = official.id
        
        db.session.commit()
        
        return {
            "message": "Incident reassigned",
            "case_id": case_id,
            "reassigned_from": old_official,
            "reassigned_to": new_official.full_name
        }


# ============ BUDGET MANAGEMENT (4 endpoints) ============

@blp.route('/budget/departments')
class MayorDepartmentBudgets(MethodView):
    """Get budget status for all departments"""
    
    @jwt_required()
    def get(self):
        """List all department budgets"""
        official = _require_mayor()
        
        budgets = DepartmentBudget.query.filter(
            DepartmentBudget.municipality_id == official.work_municipality_id
        ).all()
        
        return {
            "count": len(budgets),
            "budgets": [{
                "department": b.department_key.value if b.department_key else "Unknown",
                "fiscal_year": b.fiscal_year,
                "allocated": b.allocated_budget,
                "spent": b.spent_budget,
                "remaining": b.remaining_budget,
                "usage_percentage": b.budget_usage_percentage,
                "alert_level": b.get_budget_alert_level()
            } for b in budgets]
        }


@blp.route('/budget/departments/<department_key>')
class MayorDepartmentBudgetDetail(MethodView):
    """Manage budget for specific department"""
    
    @jwt_required()
    def get(self, department_key):
        """Get detailed budget for department"""
        official = _require_mayor()
        
        budget = DepartmentBudget.query.filter(
            and_(
                DepartmentBudget.municipality_id == official.work_municipality_id,
                DepartmentBudget.department_key == department_key,
                DepartmentBudget.fiscal_year == datetime.now().year
            )
        ).first()
        
        if not budget:
            abort(404, message="Budget not found for this department")
        
        return {
            "department": budget.department_key.value if budget.department_key else "Unknown",
            "fiscal_year": budget.fiscal_year,
            "allocated_budget": budget.allocated_budget,
            "spent_budget": budget.spent_budget,
            "remaining_budget": budget.remaining_budget,
            "usage_percentage": budget.budget_usage_percentage,
            "alert_level": budget.get_budget_alert_level(),
            "quarterly": {
                "q1": {"allocated": budget.q1_allocated, "spent": budget.q1_spent},
                "q2": {"allocated": budget.q2_allocated, "spent": budget.q2_spent},
                "q3": {"allocated": budget.q3_allocated, "spent": budget.q3_spent},
                "q4": {"allocated": budget.q4_allocated, "spent": budget.q4_spent}
            }
        }
    
    @jwt_required()
    def patch(self, department_key):
        """Update budget allocation"""
        official = _require_mayor()
        
        budget = DepartmentBudget.query.filter(
            and_(
                DepartmentBudget.municipality_id == official.work_municipality_id,
                DepartmentBudget.department_key == department_key,
                DepartmentBudget.fiscal_year == datetime.now().year
            )
        ).first()
        
        if not budget:
            abort(404, message="Budget not found")
        
        data = request.get_json()
        
        if 'allocated_budget' in data:
            budget.allocated_budget = data['allocated_budget']
        
        if 'q1_allocated' in data:
            budget.q1_allocated = data['q1_allocated']
        if 'q2_allocated' in data:
            budget.q2_allocated = data['q2_allocated']
        if 'q3_allocated' in data:
            budget.q3_allocated = data['q3_allocated']
        if 'q4_allocated' in data:
            budget.q4_allocated = data['q4_allocated']
        
        db.session.commit()
        
        return {
            "message": "Budget updated successfully",
            "department": budget.department_key.value if budget.department_key else "Unknown",
            "new_allocated": budget.allocated_budget
        }


@blp.route('/budget/alerts')
class MayorBudgetAlerts(MethodView):
    """Get budget alerts across all departments"""
    
    @jwt_required()
    def get(self):
        """Get departments with budget warnings/alerts"""
        official = _require_mayor()
        
        budgets = DepartmentBudget.query.filter(
            DepartmentBudget.municipality_id == official.work_municipality_id
        ).all()
        
        alerts = []
        for b in budgets:
            alert_level = b.get_budget_alert_level()
            if alert_level != "normal":
                alerts.append({
                    "department": b.department_key.value if b.department_key else "Unknown",
                    "alert_level": alert_level,
                    "allocated": b.allocated_budget,
                    "spent": b.spent_budget,
                    "usage_percentage": b.budget_usage_percentage,
                    "remaining": b.remaining_budget
                })
        
        return {
            "alert_count": len(alerts),
            "alerts": alerts
        }


# ============ RESOURCE MANAGEMENT (4 endpoints) ============

@blp.route('/resources')
class MayorResources(MethodView):
    """Manage municipal resources"""
    
    @jwt_required()
    def get(self):
        """List all resources in municipality"""
        official = _require_mayor()
        
        allocations = ResourceAllocation.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()
        
        return {
            "count": len(allocations),
            "resources": [{
                "resource_id": a.resource_id,
                "resource_name": a.resource.name if a.resource else "Unknown",
                "resource_type": a.resource.resource_type.value if a.resource and a.resource.resource_type else "Unknown",
                "quantity_allocated": a.quantity_allocated,
                "quantity_available": a.resource.quantity - sum(
                    u.quantity_used for u in IncidentResourceUsage.query.filter_by(resource_id=a.resource_id).all()
                ) if a.resource else 0,
                "allocation_date": a.allocation_date.isoformat() if a.allocation_date else None
            } for a in allocations]
        }
    
    @jwt_required()
    def post(self):
        """Allocate resources to municipality"""
        official = _require_mayor()
        
        data = request.get_json()
        resource_id = data.get('resource_id')
        quantity = data.get('quantity_allocated')
        
        if not resource_id or not quantity:
            abort(400, message="resource_id and quantity_allocated are required")
        
        # Check if already allocated
        existing = ResourceAllocation.query.filter(
            and_(
                ResourceAllocation.resource_id == resource_id,
                ResourceAllocation.municipality_id == official.work_municipality_id,
                ResourceAllocation.is_active == True
            )
        ).first()
        
        if existing:
            existing.quantity_allocated = quantity
            message = "Resource allocation updated"
        else:
            allocation = ResourceAllocation(
                resource_id=resource_id,
                municipality_id=official.work_municipality_id,
                quantity_allocated=quantity,
                allocation_date=datetime.now().date()
            )
            db.session.add(allocation)
            message = "Resource allocated successfully"
        
        db.session.commit()
        
        return {
            "message": message,
            "resource_id": resource_id,
            "quantity_allocated": quantity
        }, 201


@blp.route('/resource-requests')
class MayorResourceRequests(MethodView):
    """Approve or deny resource requests from department heads"""
    
    @jwt_required()
    def get(self):
        """Get all resource requests in municipality"""
        official = _require_mayor()
        
        requests = ResourceRequest.query.filter(
            ResourceRequest.municipality_id == official.work_municipality_id
        ).all()
        
        return {
            "count": len(requests),
            "requests": [{
                "id": r.id,
                "request_type": r.request_type.value,
                "status": r.status.value,
                "requested_by": r.department_head.full_name if r.department_head else "Unknown",
                "resource": r.resource.name if r.resource else r.maintenance_description,
                "estimated_cost": r.estimated_cost,
                "created_at": r.created_at.isoformat() if r.created_at else None
            } for r in requests]
        }
    
    @jwt_required()
    def patch(self):
        """Approve or deny a resource request"""
        official = _require_mayor()
        
        data = request.get_json()
        request_id = data.get('request_id')
        action = data.get('action')  # "approve" or "deny"
        notes = data.get('notes', '')
        
        if not request_id or not action:
            abort(400, message="request_id and action are required")
        
        resource_request = ResourceRequest.query.filter_by(id=request_id).first()
        if not resource_request or resource_request.municipality_id != official.work_municipality_id:
            abort(404, message="Request not found")
        
        if action == "approve":
            resource_request.status = RequestStatus.APPROVED
            message = "Request approved"
        elif action == "deny":
            resource_request.status = RequestStatus.DENIED
            message = "Request denied"
        else:
            abort(400, message="action must be 'approve' or 'deny'")
        
        resource_request.approved_by = official.id
        resource_request.approval_notes = notes
        resource_request.approved_at = datetime.utcnow()
        
        db.session.commit()
        
        return {
            "message": message,
            "request_id": request_id,
            "new_status": resource_request.status.value
        }


# ============ ANALYTICS (additional 2 endpoints) ============

@blp.route('/analytics/incidents')
class MayorIncidentAnalytics(MethodView):
    """Get municipality-wide incident analytics"""
    
    @jwt_required()
    def get(self):
        """Get comprehensive incident analytics"""
        official = _require_mayor()
        
        reports = Report.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        
        # Category breakdown
        category_count = {}
        for r in reports:
            cat = r.category.key if r.category else "Unknown"
            category_count[cat] = category_count.get(cat, 0) + 1
        
        # Status breakdown
        status_count = {}
        for r in reports:
            st = r.status.value
            status_count[st] = status_count.get(st, 0) + 1
        
        # Resolution time stats
        resolved = [r for r in reports if r.resolved_at and r.created_at]
        avg_resolution = None
        if resolved:
            hours = [(r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved]
            avg_resolution = sum(hours) / len(hours)
        
        return {
            "total_incidents": len(reports),
            "status_breakdown": status_count,
            "category_breakdown": category_count,
            "average_resolution_hours": avg_resolution,
            "high_priority_incidents": len([r for r in reports if r.severity >= 8])
        }


@blp.route('/analytics/budget')
class MayorBudgetAnalytics(MethodView):
    """Get municipality-wide budget analytics"""
    
    @jwt_required()
    def get(self):
        """Get budget analytics across all departments"""
        official = _require_mayor()
        
        budgets = DepartmentBudget.query.filter(
            DepartmentBudget.municipality_id == official.work_municipality_id
        ).all()
        
        total_allocated = sum(b.allocated_budget for b in budgets)
        total_spent = sum(b.spent_budget for b in budgets)
        
        return {
            "total_allocated_budget": total_allocated,
            "total_spent_budget": total_spent,
            "total_remaining": total_allocated - total_spent,
            "overall_usage_percentage": (total_spent / total_allocated * 100) if total_allocated > 0 else 0,
            "department_count": len(budgets),
            "departments_at_warning": len([b for b in budgets if b.get_budget_alert_level() in ["warning", "critical", "over_budget"]])
        }
