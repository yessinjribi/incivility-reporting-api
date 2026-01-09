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
from sqlalchemy.orm import joinedload
from sqlalchemy.orm.attributes import flag_modified

from database import db
from models import (
    Report, MunicipalityOfficial, Municipality, IncidentResourceUsage, 
    ResourceRequest, DepartmentBudget,
    Resource, MunicipalityResourceInventory, Category
)
from models.enums import ReportStatus, OfficialRole, DepartmentKey, ResourceRequestType, RequestStatus


blp = Blueprint(
    'department_heads',
    __name__,
    url_prefix='/api/v1/dept-heads',
    description='Department Head Incident & Resource Management'
)


def _require_dept_head():
    """Helper to check if user is a department head or mayor"""
    identity = get_jwt_identity()
    official = MunicipalityOfficial.query.filter_by(id=identity).first()
    if not official or official.role not in [OfficialRole.DEPT_HEAD, OfficialRole.MAYOR]:
        abort(403, message="Only department heads and mayors can access this endpoint")
    return official


# ============ INCIDENT MANAGEMENT (5 endpoints) ============

@blp.route('/incidents')
class DeptHeadIncidents(MethodView):
    """List all incidents for department head's department"""
    
    @jwt_required()
    def get(self):
        """Get incidents in my department with optional filtering"""
        official = _require_dept_head()
        # Optional filters from query params
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        status = request.args.get('status')

        # Base query: reports in my municipality
        query = Report.query.filter(
            Report.municipality_id == official.work_municipality_id
        )
        
        # If dept head, filter by their department only
        # If mayor, show all departments
        if official.role == OfficialRole.DEPT_HEAD:
            query = query.join(Category).filter(
                Category.department_key == official.department_key
            )

        if status:
            try:
                query = query.filter(Report.status == ReportStatus(status))
            except Exception:
                # ignore invalid status filter
                pass

        if start_date:
            try:
                sd = datetime.fromisoformat(start_date)
                query = query.filter(Report.created_at >= sd)
            except Exception:
                pass
        if end_date:
            try:
                ed = datetime.fromisoformat(end_date)
                ed = datetime(ed.year, ed.month, ed.day, 23, 59, 59)
                query = query.filter(Report.created_at <= ed)
            except Exception:
                pass

        reports = query.order_by(Report.created_at.desc()).all()

        return {
            "count": len(reports),
            "incidents": [_format_report(r) for r in reports]
        }


@blp.route('/incidents/<case_id>')
class DeptHeadIncidentDetail(MethodView):
    """Get detailed information about an incident"""
    
    @jwt_required()
    def get(self, case_id):
        """Get incident details with analytics"""
        official = _require_dept_head()
        
        # Get report with proper filtering
        # For mayors: show all incidents in their municipality
        # For dept heads: only their department's incidents
        query = Report.query.options(
            joinedload(Report.municipality),
            joinedload(Report.category),
            joinedload(Report.assigned_to_official)
        ).filter(
            Report.case_id == case_id,
            Report.municipality_id == official.work_municipality_id
        )
        
        # If dept head, restrict to their department only
        if official.role == OfficialRole.DEPT_HEAD:
            query = query.join(Category).filter(
                Category.department_key == official.department_key
            )
        
        report = query.first()
        
        if not report:
            abort(404, message="Incident not found")
        
        # Get resource usage for this incident
        try:
            resources_used = IncidentResourceUsage.query.filter_by(case_id=case_id).all()
            total_cost = sum(r.cost for r in resources_used) if resources_used else 0
        except Exception:
            resources_used = []
            total_cost = 0
        
        # Get all assigned workers from junction table
        from models.report_worker import ReportWorker
        assigned_workers = []
        try:
            report_workers = ReportWorker.query.filter_by(case_id=case_id).all()
            for rw in report_workers:
                if rw.worker:
                    assigned_workers.append({
                        "id": rw.worker_id,
                        "name": rw.worker.full_name,
                        "email": rw.worker.email,
                        "assigned_at": rw.assigned_at.isoformat() if rw.assigned_at else None
                    })
        except Exception:
            pass
        
        # Detect if boosted by mayor
        boosted = False
        try:
            history = report.status_history or []
            for h in history:
                if isinstance(h, dict) and h.get('action') == 'priority_boosted':
                    boosted = True
                    break
        except Exception:
            pass

        try:
            return {
                "case_id": report.case_id,
                "title": report.title,
                "description": report.description,
                "status": report.status.value if report.status else "unknown",
                "severity": report.severity,
                "priority_score": report.priority_score,
                "is_boosted": boosted,
                "manual_priority_boost": getattr(report, 'manual_priority_boost', 0),
                "status_history": report.status_history if hasattr(report, 'status_history') else [],
                "municipality": {
                    "id": report.municipality_id,
                    "name_fr": report.municipality.name_fr if report.municipality else None,
                    "name_en": report.municipality.name_en if report.municipality else None,
                    "name_ar": report.municipality.name_ar if report.municipality else None,
                    "governorate_fr": report.municipality.governorate_fr if report.municipality else None,
                    "governorate_en": report.municipality.governorate_en if report.municipality else None,
                    "governorate_ar": report.municipality.governorate_ar if report.municipality else None,
                } if report.municipality_id else None,
                "category": {
                    "id": report.category_id,
                    "key": report.category.key if report.category else None,
                    "name_fr": report.category.name_fr if report.category else None,
                    "name_en": report.category.name_en if report.category else None,
                    "name_ar": report.category.name_ar if report.category else None,
                    "department_key": report.category.department_key.value if report.category and report.category.department_key else None
                } if report.category_id else None,
                "location": {
                    "latitude": report.latitude,
                    "longitude": report.longitude
                },
                "reporter": {
                    "type": report.reporter_type.value if report.reporter_type else None,
                    "is_official": report.reporter_official_id is not None
                },
                "assigned_workers": assigned_workers,
                "assigned_to": assigned_workers[0] if assigned_workers else {"id": None, "name": "N/A"},
                "assigned_to_name": ", ".join([w['name'] for w in assigned_workers]) if assigned_workers else None,
                "assigned_at": report.assigned_at.isoformat() if getattr(report, 'assigned_at', None) else None,
                "resources_used": [{
                    "resource_id": ru.resource_id,
                    "resource_name": ru.resource.name if ru.resource else "Unknown",
                    "quantity": ru.quantity_used,
                    "unit": ru.unit,
                    "cost": ru.cost,
                    "usage_date": ru.usage_date.isoformat() if ru.usage_date else None
                } for ru in resources_used],
                "total_cost": total_cost,
                "photos": report.photo_urls if hasattr(report, 'photo_urls') else [],
                "validated_count": report.validated_count if hasattr(report, 'validated_count') else 0,
                "created_at": report.created_at.isoformat() if report.created_at else None,
                "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None,
                "updated_at": report.updated_at.isoformat() if hasattr(report, 'updated_at') and report.updated_at else None,
            }
        except Exception as e:
            # Let the exception bubble up to the global error handler which will add CORS headers
            raise Exception(f"Error formatting response: {str(e)}")


@blp.route('/workers')
class DeptHeadAvailableWorkers(MethodView):
    """Get available field workers in department head's department"""
    
    @jwt_required()
    def get(self):
        """Get all field workers in my department and municipality"""
        official = _require_dept_head()
        
        # Get all field workers in the same department and municipality
        workers = MunicipalityOfficial.query.filter(
            and_(
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id,
                MunicipalityOfficial.role == OfficialRole.FIELD_WORKER,
                MunicipalityOfficial.department_key == official.department_key
            )
        ).all()
        
        # Get IDs of workers who are currently assigned to active incidents in this municipality
        try:
            busy_worker_ids = db.session.query(Report.assigned_to_official_id).filter(
                Report.assigned_to_official_id.isnot(None),
                Report.status.in_([ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS]),
                Report.municipality_id == official.work_municipality_id
            ).distinct().all()
            
            busy_worker_ids = [wid[0] for wid in busy_worker_ids] if busy_worker_ids else []
        except Exception as e:
            print(f"Error getting busy workers: {e}")
            busy_worker_ids = []
        
        return {
            "workers": [{
                "id": worker.id,
                "full_name": worker.full_name,
                "email": worker.email,
                "is_available": worker.id not in busy_worker_ids
            } for worker in workers]
        }


@blp.route('/incidents/<case_id>/assign')
class DeptHeadAssignIncident(MethodView):
    """Assign an incident to one or more field workers"""
    
    @jwt_required()
    def post(self, case_id):
        """Assign incident to field worker(s) in my department"""
        from models.report_worker import ReportWorker
        import uuid
        
        official = _require_dept_head()
        
        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")
        
        data = request.get_json()
        worker_ids = data.get('worker_ids', [])
        
        # Support both single worker_id and multiple worker_ids
        if 'worker_id' in data and not worker_ids:
            worker_ids = [data['worker_id']]
        
        if not worker_ids or len(worker_ids) == 0:
            abort(400, message="At least one worker_id is required")
        
        # Verify all workers are in my department and municipality
        workers = MunicipalityOfficial.query.filter(
            and_(
                MunicipalityOfficial.id.in_(worker_ids),
                MunicipalityOfficial.work_municipality_id == official.work_municipality_id,
                MunicipalityOfficial.role == OfficialRole.FIELD_WORKER,
                MunicipalityOfficial.department_key == official.department_key
            )
        ).all()
        
        if len(workers) != len(worker_ids):
            abort(404, message="One or more workers not found in your department")
        
        # Set assigned_at timestamp if this is the first assignment
        if not report.assigned_at:
            report.assigned_at = datetime.utcnow()
        
        # Update status to assigned
        prev_status = report.status.value if report.status else 'unknown'
        report.status = ReportStatus.ASSIGNED
        
        # Create ReportWorker entries for each worker
        assigned_workers = []
        for worker in workers:
            # Check if this worker is already assigned
            existing = ReportWorker.query.filter_by(
                case_id=case_id,
                worker_id=worker.id
            ).first()
            
            if not existing:
                report_worker = ReportWorker(
                    id=str(uuid.uuid4()),
                    case_id=case_id,
                    worker_id=worker.id,
                    assigned_by_id=official.id,
                    assigned_at=datetime.utcnow()
                )
                db.session.add(report_worker)
                assigned_workers.append(worker.full_name)
        
        # Log assignment to status_history
        if not report.status_history:
            report.status_history = []
        
        report.status_history.append({
            "action": "assigned",
            "type": "assigned",
            "from_status": prev_status,
            "to_status": "assigned",
            "worker_name": ", ".join([w.full_name for w in workers]),
            "assigned_by": official.full_name,
            "official_name": official.full_name,
            "timestamp": datetime.utcnow().isoformat()
        })
        flag_modified(report, 'status_history')
        
        # Also keep the old assigned_to_official_id for backward compatibility (use first worker)
        if workers:
            report.assigned_to_official_id = workers[0].id
            report.assigned_by_official_id = official.id
        
        db.session.commit()
        
        return {
            "message": "Incident assigned successfully",
            "case_id": case_id,
            "assigned_to": [w.full_name for w in workers],
            "assigned_at": report.assigned_at.isoformat() if report.assigned_at else datetime.utcnow().isoformat()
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


@blp.route('/stats')
class DeptHeadStats(MethodView):
    """Simple stats endpoint used by frontend"""

    @jwt_required()
    def get(self):
        official = _require_dept_head()
        # Optional date range filters (expects ISO YYYY-MM-DD)
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')

        query = Report.query.join(Category).filter(
            Report.municipality_id == official.work_municipality_id,
            Category.department_key == official.department_key
        )

        if start_date:
            try:
                sd = datetime.fromisoformat(start_date)
                query = query.filter(Report.created_at >= sd)
            except Exception:
                pass
        if end_date:
            try:
                ed = datetime.fromisoformat(end_date)
                # include the whole day
                ed = datetime(ed.year, ed.month, ed.day, 23, 59, 59)
                query = query.filter(Report.created_at <= ed)
            except Exception:
                pass

        reports = query.all()

        total_reports = len(reports)
        # Active incidents: status is VALIDATED, ASSIGNED, or IN_PROGRESS
        active_statuses = [ReportStatus.VALIDATED, ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS]
        active_incidents = len([r for r in reports if r.status in active_statuses])

        # resolved count includes both RESOLVED and ARCHIVED statuses
        resolved_statuses = [ReportStatus.RESOLVED, ReportStatus.ARCHIVED]
        if start_date or end_date:
            resolved_count = len([r for r in reports if r.status in resolved_statuses and r.resolved_at and (
                (not start_date or r.resolved_at >= datetime.fromisoformat(start_date)) and
                (not end_date or r.resolved_at <= datetime.fromisoformat(end_date))
            )])
        else:
            resolved_count = len([r for r in reports if r.status in resolved_statuses and r.resolved_at and r.resolved_at.year == datetime.utcnow().year])

        # average resolution hours for resolved reports (both RESOLVED and ARCHIVED) in scope
        # Calculate from created_at to resolved_at - only for RESOLVED and ARCHIVED statuses
        resolved_reports = [r for r in reports if r.status in resolved_statuses and r.resolved_at and r.created_at]
        avg_hours = 0
        if resolved_reports:
            total_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_reports)
            avg_hours = total_hours / len(resolved_reports)

        return {
            "stats": {
                "total_reports": total_reports,
                "active_incidents": active_incidents,
                "resolved_count": resolved_count,
                "avg_resolution_hours": round(avg_hours, 2)
            }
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


@blp.route('/resource-allocations')
class DeptHeadResourceAllocations(MethodView):
    """Get resource allocations grouped by incident for this department"""

    @jwt_required()
    def get(self):
        official = _require_dept_head()

        # Get all reports in my department
        reports = Report.query.join(Category).filter(
            Report.municipality_id == official.work_municipality_id,
            Category.department_key == official.department_key
        ).all()

        case_ids = [r.case_id for r in reports]

        # Get usages for those reports
        usages = IncidentResourceUsage.query.filter(
            IncidentResourceUsage.report_id.in_(case_ids)
        ).all() if case_ids else []

        allocations = {}
        # Map for quick access to report status
        report_map = {r.case_id: r for r in reports}

        for u in usages:
            rid = u.resource_id
            if not rid:
                continue
            if rid not in allocations:
                # Prefer French name when available
                res_name = None
                try:
                    if getattr(u, 'resource', None):
                        res_name = getattr(u.resource, 'name_fr', None) or getattr(u.resource, 'name', None)
                except Exception:
                    res_name = None
                allocations[rid] = {
                    'resource_id': rid,
                    'resource_name': res_name or 'Unknown',
                    'total_allocated': 0,
                    'allocations': []
                }
            report = report_map.get(u.report_id)
            status = report.status.value if report and report.status else None
            qty = u.quantity_used or 0
            effective_qty = 0 if status == ReportStatus.RESOLVED else qty
            allocations[rid]['allocations'].append({
                'case_id': u.report_id,
                'incident_title': report.title if report else None,
                'quantity': effective_qty,
                'raw_quantity': qty,
                'unit': getattr(u, 'unit', None) or '',
                'incident_status': status
            })
            allocations[rid]['total_allocated'] += effective_qty

        return {
            'resources': list(allocations.values()),
            'count': len(allocations)
        }


@blp.route('/workers')
class DeptHeadWorkers(MethodView):
    """Return field workers for this department and simple activity counts"""

    @jwt_required()
    def get(self):
        official = _require_dept_head()

        workers = MunicipalityOfficial.query.filter_by(
            work_municipality_id=official.work_municipality_id,
            role=OfficialRole.FIELD_WORKER,
            department_key=official.department_key
        ).all()

        out = []
        for w in workers:
            # count active tasks assigned
            task_count = Report.query.filter_by(assigned_to_official_id=w.id).filter(Report.status != ReportStatus.RESOLVED).count()
            status = 'available' if task_count < 3 else 'busy'
            out.append({
                'id': str(w.id),
                'name': w.full_name,
                'active_tasks': task_count,
                'status': status
            })

        return { 'count': len(out), 'workers': out }


@blp.route('/resources')
class DeptHeadResources(MethodView):
    """Return municipal resource inventory for this department view"""

    @jwt_required()
    def get(self):
        official = _require_dept_head()

        inventories = MunicipalityResourceInventory.query.filter_by(municipality_id=official.work_municipality_id).all()
        out = []
        for inv in inventories:
            res = inv.resource
            out.append({
                'resource_id': str(res.id) if res else None,
                'name': res.name if res else (inv.resource_key if hasattr(inv, 'resource_key') else 'Unknown'),
                'total': inv.quantity_on_hand or 0,
                'available': inv.quantity_available or 0,
                'is_available': bool(inv.is_available)
            })

        return { 'count': len(out), 'resources': out }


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


@blp.route('/budget/spend')
class DeptHeadReportSpend(MethodView):
    """Allow department head to report an expenditure against their department budget"""

    @jwt_required()
    def post(self):
        official = _require_dept_head()
        data = request.get_json() or {}
        amount = data.get('amount')
        note = data.get('note')

        if not amount or amount <= 0:
            abort(400, message="A positive 'amount' is required")

        budget = DepartmentBudget.query.filter(
            and_(
                DepartmentBudget.municipality_id == official.work_municipality_id,
                DepartmentBudget.department_head_id == official.id,
                DepartmentBudget.fiscal_year == datetime.utcnow().year
            )
        ).first()

        if not budget:
            abort(404, message="No department budget found for this year")

        # Apply spending
        budget.spent_budget += amount

        try:
            from models.department_budget_transaction import DepartmentBudgetTransaction
            tx = DepartmentBudgetTransaction(
                department_budget_id=budget.id,
                municipality_id=official.work_municipality_id,
                amount=-abs(amount),  # negative for spending
                created_by_id=official.id,
                note=note or "Manual spend reported by department head"
            )
            db.session.add(tx)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            abort(500, message=f"Failed to record spending: {e}")

        return {"message": "Spend recorded", "transaction": tx.to_dict()}, 201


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
                "resource_id": r.resource_id,
                "resource": r.resource.name if r.resource else None,
                "quantity": r.requested_quantity,
                "description": r.description,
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
                description=data.get('description'),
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
        # Support BUDGET requests
        if req_type.name == 'BUDGET' or data.get('request_type') == 'budget':
            requested_budget_amount = data.get('requested_budget_amount')
            budget_justification = data.get('budget_justification')
            if not requested_budget_amount:
                abort(400, message="requested_budget_amount is required for budget requests")
            resource_req = ResourceRequest(
                department_head_id=official.id,
                municipality_id=official.work_municipality_id,
                request_type=req_type,
                requested_budget_amount=requested_budget_amount,
                budget_justification=budget_justification,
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
    from models.report_worker import ReportWorker
    
    # Detect if boosted by mayor in status_history
    boosted = False
    try:
        history = report.status_history or []
    except Exception:
        history = []
    for h in history:
        if isinstance(h, dict) and h.get('action') == 'priority_boosted':
            boosted = True
            break
    
    # Get all assigned workers from junction table
    assigned_workers = []
    try:
        report_workers = ReportWorker.query.filter_by(case_id=report.case_id).all()
        for rw in report_workers:
            if rw.worker:
                assigned_workers.append({
                    "id": rw.worker_id,
                    "name": rw.worker.full_name,
                    "email": rw.worker.email,
                    "assigned_at": rw.assigned_at.isoformat() if rw.assigned_at else None
                })
    except Exception as e:
        # Fallback to old single assignment if junction table fails
        if getattr(report, 'assigned_to_official_id', None) and getattr(report, 'assigned_to_official', None):
            assigned_workers = [{
                "id": report.assigned_to_official_id,
                "name": report.assigned_to_official.full_name,
                "email": getattr(report.assigned_to_official, 'email', ''),
                "assigned_at": report.assigned_at.isoformat() if getattr(report, 'assigned_at', None) else None
            }]

    return {
        "case_id": report.case_id,
        "title": report.title,
        "description": report.description,
        "status": report.status.value,
        "severity": report.severity,
        "priority_score": report.priority_score,
        "is_boosted": boosted,
        "manual_priority_boost": getattr(report, 'manual_priority_boost', 0),
        "location": {"lat": report.latitude, "lng": report.longitude},
        "created_at": report.created_at.isoformat() if report.created_at else None,
        "assigned_at": report.assigned_at.isoformat() if getattr(report, 'assigned_at', None) else None,
        "resolved_at": report.resolved_at.isoformat() if getattr(report, 'resolved_at', None) else None,
        "assigned_workers": assigned_workers,
        # Keep old format for backward compatibility
        "assigned_to": assigned_workers[0] if assigned_workers else None,
        "assigned_to_name": ", ".join([w['name'] for w in assigned_workers]) if assigned_workers else None
    }


@blp.route('/incidents/<case_id>/status')
class DeptHeadIncidentStatus(MethodView):
    """Update incident status (department head)"""

    @jwt_required()
    def patch(self, case_id):
        official = _require_dept_head()

        report = Report.query.filter_by(case_id=case_id).first()
        if not report or report.municipality_id != official.work_municipality_id:
            abort(404, message="Incident not found")

        data = request.get_json() or {}
        new_status = data.get('status')
        if not new_status:
            abort(400, message="Status is required")
        # Prevent setting status to ASSIGNED via generic status patch; assignment must go through the assign endpoint
        if new_status and str(new_status).upper() == ReportStatus.ASSIGNED.value:
            # If a worker is already assigned, allow keeping status, otherwise instruct to use assign API
            if not getattr(report, 'assigned_to_official_id', None):
                abort(400, message="To mark as ASSIGNED you must assign a worker via the /incidents/<case_id>/assign endpoint")

        # Preserve previous status so we can clear resolved metadata when moving away from RESOLVED
        prev_status = report.status
        prev_status_str = prev_status.value if prev_status else 'unknown'

        try:
            report.status = ReportStatus(new_status)
        except ValueError:
            abort(400, message=f"Invalid status: {new_status}")
        
        # Log status change to status_history
        if not report.status_history:
            report.status_history = []
        
        report.status_history.append({
            "action": report.status.value,
            "type": report.status.value,
            "from_status": prev_status_str,
            "to_status": report.status.value,
            "changed_by": official.full_name,
            "official_name": official.full_name,
            "timestamp": datetime.utcnow().isoformat()
        })
        flag_modified(report, 'status_history')

        # If marking as resolved, record resolved_by and resolved_at
        if report.status == ReportStatus.RESOLVED:
            report.resolved_by_official_id = official.id
            if not report.resolved_at:  # Only set if not already resolved
                report.resolved_at = datetime.utcnow()
            
            # Deduct predefined incident category budget from department budget
            from models.incident_category import IncidentCategoryModel
            
            incident_category = IncidentCategoryModel.query.filter_by(id=report.category_id).first()
            standard_cost = incident_category.standard_resolution_cost if incident_category and incident_category.standard_resolution_cost else 0.0
            
            if standard_cost > 0:
                budget = DepartmentBudget.query.filter_by(
                    municipality_id=report.municipality_id,
                    fiscal_year=datetime.utcnow().year
                ).join(MunicipalityOfficial).filter(
                    MunicipalityOfficial.department_key == official.department_key
                ).first()
                
                if budget:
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
            
            # Return depreciable resources to inventory
            from models.municipality_resource_inventory import MunicipalityResourceInventory
            from models.resource import Resource
            
            resource_usages = IncidentResourceUsage.query.filter_by(report_id=case_id).all()
            for usage in resource_usages:
                resource = Resource.query.filter_by(id=usage.resource_id).first()
                if resource and resource.is_depreciable:
                    inventory = MunicipalityResourceInventory.query.filter_by(
                        municipality_id=report.municipality_id,
                        resource_id=usage.resource_id
                    ).first()
                    
                    if inventory:
                        # Reduce allocated quantity
                        inventory.quantity_allocated = max(0, inventory.quantity_allocated - usage.quantity_used)
                        # Return depreciable items to inventory
                        inventory.quantity_on_hand += usage.quantity_used
                        inventory.quantity_available = inventory.quantity_on_hand - inventory.quantity_allocated
            
            # When resolved, remove all worker assignments (free all workers)
            from models.report_worker import ReportWorker
            ReportWorker.query.filter_by(case_id=case_id).delete()
        
        # If status is moved back to RECEIVED or VALIDATED, clear all worker assignments
        elif report.status in [ReportStatus.RECEIVED, ReportStatus.VALIDATED]:
            from models.report_worker import ReportWorker
            ReportWorker.query.filter_by(case_id=case_id).delete()
            report.assigned_at = None
        
        # ARCHIVED status keeps the resolved_at timestamp (don't clear it)
        elif report.status != ReportStatus.ARCHIVED:
            # If the report was previously resolved but is now moved back to another status (not archived),
            # clear resolved metadata so analytics (resolved counts) reflect current state.
            if prev_status == ReportStatus.RESOLVED:
                report.resolved_by_official_id = None
                report.resolved_at = None

        db.session.commit()

        return {
            "message": "Incident status updated",
            "case_id": report.case_id,
            "status": report.status.value,
            "updated_at": getattr(report, 'updated_at', None).isoformat() if getattr(report, 'updated_at', None) else None
        }
