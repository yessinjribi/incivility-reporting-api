# resources/mayors.py
"""
Mayor endpoints for municipality-wide oversight, budget management, and resource allocation.
Authorization: Only MAYOR role can access. Must have authority over the municipality.
"""

from flask import request
from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import and_, func, case, desc
from collections import defaultdict
from sqlalchemy.orm.attributes import flag_modified
import math

from database import db
from models import (
    Report, MunicipalityOfficial, Municipality, IncidentResourceUsage, 
    ResourceRequest, DepartmentBudget, Resource, MunicipalityResourceInventory,
    Category
)
from models import DepartmentBudgetTransaction, MunicipalityBudgetTransaction
from models.enums import ReportStatus, OfficialRole, RequestStatus, DepartmentKey, ResourceRequestType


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


def _get_period_filter(period, reports_query):
    """Apply period filter to reports query"""
    now = datetime.utcnow()
    
    if period == 'week':
        start_date = now - timedelta(days=7)
    elif period == 'month':
        start_date = now - timedelta(days=30)
    elif period == 'quarter':
        start_date = now - timedelta(days=90)
    elif period == 'year':
        start_date = now - timedelta(days=365)
    else:
        start_date = None
    
    if start_date:
        return reports_query.filter(Report.created_at >= start_date)
    return reports_query


def _generate_suggestions(municipality_id):
    """Generate AI-powered suggestions based on recurring issues"""
    suggestions = []
    
    # Get reports from last 3 months
    three_months_ago = datetime.utcnow() - timedelta(days=90)
    recent_reports = Report.query.filter(
        Report.municipality_id == municipality_id,
        Report.created_at >= three_months_ago
    ).all()
    
    # Group by category and location (within 100m radius)
    location_clusters = defaultdict(list)
    
    for report in recent_reports:
        # Create location cluster key (round to 3 decimals ~100m precision)
        loc_key = (round(report.latitude, 3), round(report.longitude, 3), report.category_id)
        location_clusters[loc_key].append(report)
    
    # Analyze clusters for recurring issues
    for (lat, lon, category_id), cluster_reports in location_clusters.items():
        if len(cluster_reports) >= 5:  # 5+ reports in same area
            category = Category.query.get(category_id)
            
            # Get average priority score
            avg_priority = sum(r.priority_score for r in cluster_reports) / len(cluster_reports)
            
            suggestion = {
                "type": "recurring_issue",
                "severity": "high" if len(cluster_reports) >= 10 else "medium",
                "location": {"latitude": lat, "longitude": lon},
                "category": category.name_en if category else "Unknown",
                "category_key": category.key if category else None,
                "report_count": len(cluster_reports),
                "average_priority": round(avg_priority, 2),
                "message": f"{len(cluster_reports)} reports of '{category.name_en if category else 'Unknown'}' in this area",
                "recommendation": _get_recommendation(category.key if category else None, len(cluster_reports))
            }
            suggestions.append(suggestion)
    
    # Sort by severity and report count
    suggestions.sort(key=lambda x: (x['severity'] == 'high', x['report_count']), reverse=True)
    
    return suggestions[:10]  # Return top 10 suggestions


def _get_recommendation(category_key, count):
    """Get specific recommendation based on category"""
    recommendations = {
        "overflowing_trash_bin": f"Consider adding {math.ceil(count / 5)} additional trash bins in this area",
        "pothole": "Schedule road resurfacing project for this street",
        "broken_streetlight": "Install additional street lighting infrastructure",
        "damaged_park_bench": "Increase maintenance frequency in this park",
        "illegal_dumping": "Install surveillance cameras and increase patrols",
        "stray_animals": "Set up animal control station in this neighborhood",
        "damaged_playground_equipment": "Conduct comprehensive playground safety audit"
    }
    
    return recommendations.get(category_key, f"Increase preventive maintenance and monitoring in this area")


# ============ DASHBOARD & ANALYTICS (2 endpoints) ============

@blp.route('/dashboard')
class MayorDashboard(MethodView):
    """Get municipality-wide dashboard overview"""
    
    @jwt_required()
    def get(self):
        """Get dashboard metrics for the municipality
        
        Query Parameters:
        - period: Filter data by period (week, month, quarter, year)
        """
        official = _require_mayor()
        period = request.args.get('period', 'month')
        
        # Base query for reports
        base_reports_query = Report.query.filter_by(municipality_id=official.work_municipality_id)
        
        # Apply period filter
        period_reports_query = _get_period_filter(period, base_reports_query)
        period_reports = period_reports_query.all()
        
        # Get all reports for comparison
        all_reports = base_reports_query.all()
        
        # Get previous period for comparison
        if period == 'week':
            prev_start = datetime.utcnow() - timedelta(days=14)
            prev_end = datetime.utcnow() - timedelta(days=7)
        elif period == 'month':
            prev_start = datetime.utcnow() - timedelta(days=60)
            prev_end = datetime.utcnow() - timedelta(days=30)
        elif period == 'quarter':
            prev_start = datetime.utcnow() - timedelta(days=180)
            prev_end = datetime.utcnow() - timedelta(days=90)
        elif period == 'year':
            prev_start = datetime.utcnow() - timedelta(days=730)
            prev_end = datetime.utcnow() - timedelta(days=365)
        else:
            prev_start = prev_end = None
        
        prev_period_count = 0
        if prev_start and prev_end:
            prev_period_count = base_reports_query.filter(
                Report.created_at >= prev_start,
                Report.created_at < prev_end
            ).count()
        
        # Calculate change percentage
        current_count = len(period_reports)
        if prev_period_count > 0:
            change_pct = ((current_count - prev_period_count) / prev_period_count) * 100
        else:
            change_pct = 0 if current_count == 0 else 100
        
        # Budget info
        budgets = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()
        
        total_budget = sum(b.allocated_budget for b in budgets)
        total_spent = sum(b.spent_budget for b in budgets)
        
        usage_percentage = (total_spent / total_budget * 100) if total_budget > 0 else 0
        alert_level = "critical" if usage_percentage > 90 else "warning" if usage_percentage > 75 else "normal"
        
        # Resource info
        inventories = MunicipalityResourceInventory.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        
        total_resources = sum(i.quantity_on_hand for i in inventories)
        resources_allocated = sum(i.quantity_allocated for i in inventories)
        resources_available = sum(i.quantity_available for i in inventories)
        critically_low = len([i for i in inventories if i.quantity_on_hand > 0 and (i.quantity_available / i.quantity_on_hand) < 0.1])
        
        # Pending actions
        pending_requests = ResourceRequest.query.filter_by(
            municipality_id=official.work_municipality_id,
            status=RequestStatus.PENDING
        ).count()
        
        urgent_reports = len([r for r in period_reports if r.priority_score >= 9])
        departments_at_risk = len([b for b in budgets if b.allocated_budget > 0 and (b.spent_budget / b.allocated_budget) > 0.75])
        
        # Calculate average resolution time
        resolved_reports = [r for r in period_reports if r.status == ReportStatus.RESOLVED and r.resolved_at]
        if resolved_reports:
            resolution_times = [(r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_reports]
            avg_resolution_hours = sum(resolution_times) / len(resolution_times)
        else:
            avg_resolution_hours = 0
        
        # Top categories
        category_counts = defaultdict(int)
        for report in period_reports:
            if report.category:
                category_counts[report.category.name_en] += 1
        
        top_categories = sorted(category_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        return {
            "municipality": {
                "id": official.work_municipality_id,
                "name": official.home_municipality.name_en if official.home_municipality else "Unknown"
            },
            "period": period,
            "incidents": {
                "total": len(all_reports),
                "current_period": current_count,
                "previous_period": prev_period_count,
                "change_percentage": round(change_pct, 1),
                "by_status": {
                    "received": len([r for r in period_reports if r.status == ReportStatus.RECEIVED]),
                    "validated": len([r for r in period_reports if r.status == ReportStatus.VALIDATED]),
                    "assigned": len([r for r in period_reports if r.status == ReportStatus.ASSIGNED]),
                    "in_progress": len([r for r in period_reports if r.status == ReportStatus.IN_PROGRESS]),
                    "resolved": len([r for r in period_reports if r.status == ReportStatus.RESOLVED]),
                    "archived": len([r for r in period_reports if r.status == ReportStatus.ARCHIVED])
                },
                "high_priority": len([r for r in period_reports if r.priority_score >= 8]),
                "critical": len([r for r in period_reports if r.priority_score >= 9.5]),
                "average_resolution_hours": round(avg_resolution_hours, 2)
            },
            "budget": {
                "total_allocated": total_budget,
                "total_spent": total_spent,
                "remaining": total_budget - total_spent,
                "usage_percentage": round(usage_percentage, 2),
                "alert_level": alert_level,
                "departments_at_risk": departments_at_risk
            },
            "resources": {
                "total_on_hand": total_resources,
                "allocated": resources_allocated,
                "available": resources_available,
                "utilization_rate": round((resources_allocated / total_resources * 100) if total_resources > 0 else 0, 2),
                "critically_low": critically_low
            },
            "pending_actions": {
                "total_requests": pending_requests,
                "urgent_reports": urgent_reports,
                "departments_with_alerts": departments_at_risk
            },
            "top_categories": [{"category": cat, "count": count} for cat, count in top_categories],
            "last_updated": datetime.utcnow().isoformat()
        }


@blp.route('/stats')
class MayorStats(MethodView):
    """Lightweight stats endpoint (alias)"""

    @jwt_required()
    def get(self):
        official = _require_mayor()

        # Parse optional date range params (ISO format: YYYY-MM-DD or full ISO)
        start_raw = request.args.get('start_date')
        end_raw = request.args.get('end_date')
        now = datetime.utcnow()
        try:
            start_dt = datetime.fromisoformat(start_raw) if start_raw else (now - timedelta(days=30))
        except Exception:
            start_dt = now - timedelta(days=30)

        try:
            end_dt = datetime.fromisoformat(end_raw) if end_raw else now
        except Exception:
            end_dt = now

        # Ensure start <= end
        if start_dt > end_dt:
            start_dt, end_dt = end_dt, start_dt

        base = Report.query.filter_by(municipality_id=official.work_municipality_id)

        # Total reports created within range
        total_reports = base.filter(Report.created_at >= start_dt, Report.created_at <= end_dt).count()

        # Active incidents: status is VALIDATED, ASSIGNED, or IN_PROGRESS (current status, not filtered by date)
        active_statuses = [ReportStatus.VALIDATED, ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS]
        active_incidents = base.filter(Report.status.in_(active_statuses)).count()

        # Resolved incidents: status is RESOLVED or ARCHIVED (resolved_at within range)
        resolved_statuses = [ReportStatus.RESOLVED, ReportStatus.ARCHIVED]
        resolved_q = base.filter(
            Report.status.in_(resolved_statuses),
            Report.resolved_at.isnot(None),
            Report.resolved_at >= start_dt,
            Report.resolved_at <= end_dt
        )
        resolved_count = resolved_q.count()

        # Average resolution time from created_at to resolved_at for resolved/archived reports
        resolved_reports = resolved_q.all()
        if resolved_reports:
            resolution_times = [(r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_reports if r.created_at]
            avg_resolution_hours = sum(resolution_times) / len(resolution_times) if resolution_times else 0
        else:
            avg_resolution_hours = 0

        return {
            "stats": {
                "total_reports": total_reports,
                "active_incidents": active_incidents,
                "resolved_count": resolved_count,
                "avg_resolution_hours": round(avg_resolution_hours, 2)
            },
            "start_date": start_dt.isoformat(),
            "end_date": end_dt.isoformat()
        }


@blp.route('/ai-suggestions')
class MayorAISuggestions(MethodView):
    @jwt_required()
    def get(self):
        official = _require_mayor()
        suggestions = _generate_suggestions(official.work_municipality_id)
        return {"suggestions": suggestions}


@blp.route('/approvals/pending')
class MayorPendingApprovals(MethodView):
    @jwt_required()
    def get(self):
        official = _require_mayor()
        # Simple mapping: pending resource requests
        pending = ResourceRequest.query.filter_by(municipality_id=official.work_municipality_id, status=RequestStatus.PENDING).order_by(ResourceRequest.created_at.desc()).limit(20).all()
        approvals = [
            {
                "id": pr.id,
                "title": pr.title if hasattr(pr, 'title') else f"Request #{pr.id}",
                "department": pr.department_key.value if pr.department_key else None,
                "requested_at": pr.created_at.isoformat()
            }
            for pr in pending
        ]
        return {"approvals": approvals}


@blp.route('/reports/recent')
class MayorRecentReports(MethodView):
    @jwt_required()
    def get(self):
        official = _require_mayor()
        limit = int(request.args.get('limit', 5))
        reports = Report.query.filter_by(municipality_id=official.work_municipality_id).order_by(Report.created_at.desc()).limit(limit).all()
        return {
            "reports": [
                {
                    "id": r.case_id,
                    "title": r.title,
                    "description": r.description,
                    "status": r.status.value,
                    "priority_score": r.priority_score,
                    "municipality_name": r.municipality.name_en if r.municipality else None,
                    "created_at": r.created_at.isoformat(),
                    # Expose whether this report was boosted so UI can render correctly without full history
                    "is_boosted": any((isinstance(h, dict) and h.get('action') == 'priority_boosted') for h in (r.status_history or [])),
                    "manual_priority_boost": r.manual_priority_boost
                }
                for r in reports
            ]
        }


@blp.route('/analytics/details')
class MayorAnalyticsDetails(MethodView):
    """Get detailed analytics breakdown"""
    
    @jwt_required()
    def get(self):
        """Get comprehensive municipality analytics
        
        Query Parameters:
        - period: Filter data by period (week, month, quarter, year)
        - include_suggestions: Include AI suggestions (default: true)
        """
        official = _require_mayor()
        period = request.args.get('period', 'month')
        include_suggestions = request.args.get('include_suggestions', 'true').lower() == 'true'
        
        # Get reports with period filter
        base_query = Report.query.filter_by(municipality_id=official.work_municipality_id)
        period_query = _get_period_filter(period, base_query)
        reports = period_query.all()
        
        # === 1. Report Analytics ===
        category_stats = defaultdict(lambda: {"count": 0, "total_priority": 0, "resolution_times": []})
        department_stats = defaultdict(lambda: {"count": 0, "total_priority": 0, "resolution_times": []})
        priority_distribution = defaultdict(int)
        
        for report in reports:
            # Category stats
            cat_name = report.category.name_en if report.category else "Unknown"
            category_stats[cat_name]["count"] += 1
            category_stats[cat_name]["total_priority"] += report.priority_score
            
            # Department stats
            dept_name = report.category.department_key.value if report.category else "unknown"
            department_stats[dept_name]["count"] += 1
            department_stats[dept_name]["total_priority"] += report.priority_score
            
            # Resolution time
            if report.status == ReportStatus.RESOLVED and report.resolved_at:
                res_time = (report.resolved_at - report.created_at).total_seconds() / 3600
                category_stats[cat_name]["resolution_times"].append(res_time)
                department_stats[dept_name]["resolution_times"].append(res_time)
            
            # Priority distribution (by score buckets)
            priority_bucket = int(report.priority_score)
            priority_distribution[priority_bucket] += 1
        
        # Calculate averages
        report_analytics = {
            "by_category": [
                {
                    "category": cat,
                    "count": data["count"],
                    "percentage": round((data["count"] / len(reports) * 100) if reports else 0, 2),
                    "avg_priority": round(data["total_priority"] / data["count"], 2) if data["count"] > 0 else 0,
                    "avg_resolution_hours": round(sum(data["resolution_times"]) / len(data["resolution_times"]), 2) if data["resolution_times"] else 0
                }
                for cat, data in sorted(category_stats.items(), key=lambda x: x[1]["count"], reverse=True)
            ],
            "by_department": [
                {
                    "department": dept,
                    "count": data["count"],
                    "percentage": round((data["count"] / len(reports) * 100) if reports else 0, 2),
                    "avg_priority": round(data["total_priority"] / data["count"], 2) if data["count"] > 0 else 0,
                    "avg_resolution_hours": round(sum(data["resolution_times"]) / len(data["resolution_times"]), 2) if data["resolution_times"] else 0
                }
                for dept, data in sorted(department_stats.items(), key=lambda x: x[1]["count"], reverse=True)
            ],
            "priority_distribution": [
                {"priority_score": score, "count": count}
                for score, count in sorted(priority_distribution.items())
            ],
            "resolution_rate": round((len([r for r in reports if r.status == ReportStatus.RESOLVED]) / len(reports) * 100) if reports else 0, 2)
        }
        
        # === 2. Budget Analytics ===
        budgets = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()
        
        budget_analytics = {
            "by_department": [
                {
                    "department": b.department_head.department_key.value if b.department_head else "unknown",
                    "allocated": b.allocated_budget,
                    "spent": b.spent_budget,
                    "remaining": b.remaining_budget,
                    "usage_percentage": round(b.budget_usage_percentage, 2),
                    "quarterly": {
                        "q1": {"allocated": b.q1_allocated, "spent": b.q1_spent},
                        "q2": {"allocated": b.q2_allocated, "spent": b.q2_spent},
                        "q3": {"allocated": b.q3_allocated, "spent": b.q3_spent},
                        "q4": {"allocated": b.q4_allocated, "spent": b.q4_spent}
                    },
                    "alert_status": "critical" if b.budget_usage_percentage > 90 else "warning" if b.budget_usage_percentage > 75 else "normal"
                }
                for b in budgets
            ],
            "total_allocated": sum(b.allocated_budget for b in budgets),
            "total_spent": sum(b.spent_budget for b in budgets),
            "total_remaining": sum(b.remaining_budget for b in budgets)
        }
        
        # === 3. Resource Analytics ===
        inventories = MunicipalityResourceInventory.query.filter_by(
            municipality_id=official.work_municipality_id
        ).join(Resource).all()
        
        resource_analytics = {
            "by_type": defaultdict(lambda: {"count": 0, "on_hand": 0, "allocated": 0, "available": 0}),
            "top_utilized": []
        }
        
        for inv in inventories:
            resource_type = inv.resource.resource_type if inv.resource else "unknown"
            resource_analytics["by_type"][resource_type]["count"] += 1
            resource_analytics["by_type"][resource_type]["on_hand"] += inv.quantity_on_hand
            resource_analytics["by_type"][resource_type]["allocated"] += inv.quantity_allocated
            resource_analytics["by_type"][resource_type]["available"] += inv.quantity_available
        
        # Convert to list
        resource_analytics["by_type"] = [
            {
                "type": rtype,
                "count": data["count"],
                "on_hand": data["on_hand"],
                "allocated": data["allocated"],
                "available": data["available"],
                "utilization_rate": round((data["allocated"] / data["on_hand"] * 100) if data["on_hand"] > 0 else 0, 2)
            }
            for rtype, data in resource_analytics["by_type"].items()
        ]
        
        # Top utilized resources
        resource_analytics["top_utilized"] = [
            {
                "resource_id": inv.resource_id,
                "resource_name": inv.resource.name if inv.resource else "Unknown",
                "on_hand": inv.quantity_on_hand,
                "allocated": inv.quantity_allocated,
                "utilization_rate": round((inv.quantity_allocated / inv.quantity_on_hand * 100) if inv.quantity_on_hand > 0 else 0, 2),
                "alert": "low_stock" if inv.quantity_on_hand > 0 and (inv.quantity_available / inv.quantity_on_hand) < 0.1 else None
            }
            for inv in sorted(inventories, key=lambda x: (x.quantity_allocated / x.quantity_on_hand) if x.quantity_on_hand > 0 else 0, reverse=True)[:10]
        ]
        
        # === 4. Map Data (Incident Hotspots) ===
        map_data = {
            "incidents": [
                {
                    "latitude": r.latitude,
                    "longitude": r.longitude,
                    "priority_score": r.priority_score,
                    "category": r.category.key if r.category else "unknown",
                    "status": r.status.value,
                    "case_id": r.case_id
                }
                for r in reports
            ],
            "hotspots": []
        }
        
        # Generate hotspots (cluster nearby incidents)
        location_clusters = defaultdict(list)
        for report in reports:
            loc_key = (round(report.latitude, 2), round(report.longitude, 2))
            location_clusters[loc_key].append(report)
        
        map_data["hotspots"] = [
            {
                "latitude": lat,
                "longitude": lon,
                "incident_count": len(cluster),
                "avg_priority": round(sum(r.priority_score for r in cluster) / len(cluster), 2),
                "severity": "high" if len(cluster) >= 10 else "medium" if len(cluster) >= 5 else "low"
            }
            for (lat, lon), cluster in location_clusters.items()
            if len(cluster) >= 3  # Only show clusters with 3+ incidents
        ]
        
        # === 5. AI Suggestions ===
        suggestions = []
        if include_suggestions:
            suggestions = _generate_suggestions(official.work_municipality_id)
        
        return {
            "period": period,
            "report_analytics": report_analytics,
            "budget_analytics": budget_analytics,
            "resource_analytics": resource_analytics,
            "map_data": map_data,
            "suggestions": suggestions,
            "generated_at": datetime.utcnow().isoformat()
        }


# ============ REPORTS MANAGEMENT (3 endpoints) ============

@blp.route('/reports')
class MayorReportsList(MethodView):
    """List all reports"""
    
    @jwt_required()
    def get(self):
        """Get all reports for the municipality
        
        Query Parameters:
        - status: Filter by status
        - priority_min: Minimum priority score (0-10)
        - category: Filter by category key
        - period: Filter by period (week, month, quarter, year)
        - page: Page number (default: 1)
        - per_page: Items per page (default: 50)
        """
        official = _require_mayor()
        
        # Base query
        query = Report.query.filter_by(municipality_id=official.work_municipality_id)
        
        # Apply filters
        status = request.args.get('status')
        if status:
            try:
                query = query.filter_by(status=ReportStatus(status))
            except ValueError:
                pass
        
        priority_min = request.args.get('priority_min', type=float)
        if priority_min is not None:
            query = query.filter(Report.priority_score >= priority_min)
        
        category = request.args.get('category')
        if category:
            query = query.join(Category).filter(Category.key == category)

        # Filter by department_key (category.department_key)
        department_key = request.args.get('department_key')
        if department_key:
            try:
                dept_enum = DepartmentKey(department_key)
                query = query.join(Category).filter(Category.department_key == dept_enum)
            except Exception:
                # ignore invalid department_key values
                pass
        
        period = request.args.get('period')
        if period:
            query = _get_period_filter(period, query)

        # Optional explicit date range (ISO date strings)
        start_raw = request.args.get('start_date')
        end_raw = request.args.get('end_date')
        now = datetime.utcnow()
        try:
            start_dt = datetime.fromisoformat(start_raw) if start_raw else None
        except Exception:
            start_dt = None
        try:
            end_dt = datetime.fromisoformat(end_raw) if end_raw else None
        except Exception:
            end_dt = None

        if start_dt and end_dt:
            # Ensure ordering
            if start_dt > end_dt:
                start_dt, end_dt = end_dt, start_dt
            query = query.filter(Report.created_at >= start_dt, Report.created_at <= end_dt)
        
        # Pagination
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        
        # Sort by priority score descending
        query = query.order_by(Report.priority_score.desc(), Report.created_at.desc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        return {
            "reports": [
                {
                    "case_id": r.case_id,
                    "title": r.title,
                    "description": r.description,
                    "category": r.category.name_en if r.category else "Unknown",
                    "category_key": r.category.key if r.category else None,
                    "status": r.status.value,
                    "priority_score": r.priority_score,
                    "severity": r.severity,
                    "location": {"latitude": r.latitude, "longitude": r.longitude},
                    "assigned_to": r.assigned_to_official.full_name if r.assigned_to_official else None,
                    "created_at": r.created_at.isoformat(),
                    "resolved_at": r.resolved_at.isoformat() if r.resolved_at else None
                }
                for r in pagination.items
            ],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": pagination.total,
                "pages": pagination.pages,
                "has_next": pagination.has_next,
                "has_prev": pagination.has_prev
            }
        }


@blp.route('/reports/<string:report_id>')
class MayorReportDetails(MethodView):
    """Get specific report details"""
    
    @jwt_required()
    def get(self, report_id):
        """Get detailed information about a specific report"""
        official = _require_mayor()
        
        report = Report.query.filter_by(
            case_id=report_id,
            municipality_id=official.work_municipality_id
        ).first()
        
        if not report:
            abort(404, message="Report not found")
        
        return {
            "case_id": report.case_id,
            "title": report.title,
            "description": report.description,
            "category": {
                "key": report.category.key if report.category else None,
                "name_en": report.category.name_en if report.category else "Unknown",
                "name_fr": report.category.name_fr if report.category else "Unknown",
                "department": report.category.department_key.value if report.category else None
            },
            "status": report.status.value,
            "priority_score": report.priority_score,
            "severity": report.severity,
            "manual_priority_boost": report.manual_priority_boost,
            "location": {
                "latitude": report.latitude,
                "longitude": report.longitude
            },
            "reporter": {
                "type": report.reporter_type.value,
                "name": report.reporter_citizen.full_name if report.reporter_citizen else (report.reporter_official.full_name if report.reporter_official else "Anonymous")
            },
            "assignment": {
                "assigned_to": report.assigned_to_official.full_name if report.assigned_to_official else None,
                "assigned_by": report.assigned_by_official.full_name if report.assigned_by_official else None,
                "resolved_by": report.resolved_by_official.full_name if report.resolved_by_official else None
            },
            "photos": report.photos,
            "citizen_confirmations": report.citizen_confirmations,
            "resolution_submissions": report.resolution_submissions,
            "status_history": report.status_history,
            "created_at": report.created_at.isoformat(),
            "updated_at": report.updated_at.isoformat(),
            "resolved_at": report.resolved_at.isoformat() if report.resolved_at else None
        }


@blp.route('/reports/<string:report_id>/boost-priority')
class MayorBoostPriority(MethodView):
    """Boost report priority score"""
    
    @jwt_required()
    def post(self, report_id):
        """Boost priority score by +3 points
        
        Request body (optional):
        {
            "reason": "High public attention"
        }
        """
        official = _require_mayor()
        data = request.get_json() or {}
        
        report = Report.query.filter_by(
            case_id=report_id,
            municipality_id=official.work_municipality_id
        ).first()
        
        if not report:
            abort(404, message="Report not found")
        
        # Prevent multiple manual boosts for the same report
        try:
            history = report.status_history or []
        except Exception:
            history = []

        already_boosted = False
        for h in history:
            if isinstance(h, dict) and h.get('action') == 'priority_boosted':
                already_boosted = True
                break

        if already_boosted:
            abort(400, message='Priority already boosted')

        # Add +3 to manual priority boost
        old_priority = report.priority_score
        report.manual_priority_boost += 3.0

        # Recalculate priority score (cap at 10.0)
        report.priority_score = min(10.0, report.priority_score + 3.0)
        
        # Log the boost in status history
        boost_entry = {
            "action": "priority_boosted",
            "from_priority": old_priority,
            "to_priority": report.priority_score,
            "boost_amount": 3.0,
            "boosted_by_official_id": official.id,
            "boosted_by_name": official.full_name,
            "reason": data.get('reason', 'Mayor priority boost'),
            "timestamp": datetime.utcnow().isoformat()
        }
        
        if not isinstance(report.status_history, list):
            report.status_history = []
        report.status_history.append(boost_entry)
        # Ensure SQLAlchemy detects changes to the JSON column
        try:
            flag_modified(report, 'status_history')
        except Exception:
            # If flag_modified not available or fails, reassign to force dirty flag
            report.status_history = list(report.status_history)
        
        db.session.commit()
        
        return {
            "message": "Priority boosted successfully",
            "case_id": report.case_id,
            "old_priority": old_priority,
            "new_priority": report.priority_score,
            "boost_amount": 3.0
        }, 200


# ============ BUDGET MANAGEMENT (4 endpoints) ============

@blp.route('/budget')
class MayorBudgetList(MethodView):
    """List all department budgets"""
    
    @jwt_required()
    def get(self):
        """Get all department budgets for the municipality"""
        official = _require_mayor()
        
        # Get municipality and overall budget
        municipality = Municipality.query.get(official.work_municipality_id)
        if not municipality:
            abort(404, message="Municipality not found")
            
        overall_budget_val = getattr(municipality, 'overall_budget', 0.0) or 0.0
        print(f"DEBUG: Municipality {municipality.id} has overall_budget: {overall_budget_val}")
        
        # Get department budgets
        budgets = []
        budgets_out = []
        total_spent = 0.0
        total_allocated = 0.0
        
        try:
            # Query department budgets by municipality_id
            budgets = DepartmentBudget.query.filter_by(
                municipality_id=official.work_municipality_id,
                fiscal_year=datetime.utcnow().year,
                is_active=True
            ).join(DepartmentBudget.department_head).all()
            
            print(f"DEBUG GET: Querying department budgets for municipality {official.work_municipality_id}, year {datetime.utcnow().year}")
            print(f"DEBUG GET: Raw query result count: {len(budgets)}")
            
            for budget in budgets:
                print(f"DEBUG GET: Budget ID {budget.id} - dept_head_id: {budget.department_head_id}, allocated: {budget.allocated_budget}, spent: {budget.spent_budget}")
                
                # Get department info from the department head relationship
                if budget.department_head and budget.department_head.department_key:
                    dept_key = budget.department_head.department_key.value
                    dept_head_name = budget.department_head.full_name
                    
                    print(f"DEBUG GET: Processing budget for department {dept_key} with head {dept_head_name}")
                    
                    budgets_out.append({
                        "key": dept_key,
                        "department": dept_key,
                        "department_head": dept_head_name,
                        "allocated": budget.allocated_budget or 0,
                        "spent": budget.spent_budget or 0,
                        "remaining": (budget.allocated_budget or 0) - (budget.spent_budget or 0),
                        "usage_percentage": round((budget.spent_budget or 0) / (budget.allocated_budget or 1) * 100, 2) if budget.allocated_budget else 0,
                        "alert_status": "normal"
                    })
                    total_allocated += (budget.allocated_budget or 0)
                    total_spent += (budget.spent_budget or 0)
                else:
                    print(f"DEBUG GET: Budget {budget.id} has no valid department head - skipping")
                
            print(f"DEBUG GET: Processed {len(budgets_out)} valid budgets, total_allocated: {total_allocated}, total_spent: {total_spent}")
        except Exception as e:
            print(f"Error getting department budgets: {e}")
            import traceback
            traceback.print_exc()
            # Fallback to empty budgets
            budgets = []
            budgets_out = []
            total_spent = 0.0
            total_allocated = 0.0
        
        # total_remaining should be how much budget is left to allocate to departments
        total_remaining = overall_budget_val - total_allocated

        try:
            last_tx = MunicipalityBudgetTransaction.query.filter_by(municipality_id=official.work_municipality_id).order_by(MunicipalityBudgetTransaction.created_at.desc()).first()
            last_updated_ts = last_tx.created_at.isoformat() if last_tx else None
        except Exception as e:
            print(f"Error getting last transaction: {e}")
            last_updated_ts = None
        
        result = {
            "budgets": budgets_out,
            "total_budget": overall_budget_val,
            "total_allocated": total_allocated,
            "total_budget_last_updated": last_updated_ts
        }
        
        print(f"DEBUG: Returning result with overall_budget: {overall_budget_val}, total_allocated: {total_allocated}")
        return result


@blp.route('/budget/overall')
class MayorBudgetOverall(MethodView):
    """Increment or set municipality overall budget"""

    @jwt_required()
    def post(self):
        """Increment the municipality overall budget.

        Request body: { "amount": 5000 }
        """
        official = _require_mayor()
        data = request.get_json() or {}
        try:
            amount = float(data.get('amount', 0))
        except Exception:
            abort(400, message="Invalid amount")

        if amount == 0:
            abort(400, message="amount must be non-zero")

        municipality = Municipality.query.get(official.work_municipality_id)
        if not municipality:
            abort(404, message="Municipality not found")

        # initialize if attribute absent
        current = getattr(municipality, 'overall_budget', 0.0) or 0.0
        municipality.overall_budget = current + amount
        municipality.updated_at = datetime.utcnow() if hasattr(municipality, 'updated_at') else None
        
        try:
            db.session.add(municipality)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            abort(500, message=f"Failed to update municipality budget: {str(e)}")

        # record overall budget transaction
        try:
            mtx = MunicipalityBudgetTransaction(
                municipality_id=municipality.id,
                amount=amount,
                created_by_id=official.id,
                note='Increment via mayor overall endpoint'
            )
            db.session.add(mtx)
            db.session.commit()
        except Exception:
            db.session.rollback()

        # Recompute summary - use fresh session
        try:
            budgets = DepartmentBudget.query.filter_by(
                municipality_id=official.work_municipality_id,
                is_active=True
            ).all()
            total_spent = sum(b.spent_budget for b in budgets)
            total_allocated = sum(b.allocated_budget for b in budgets)
        except Exception as e:
            # Handle case where DepartmentBudget table doesn't exist or has schema issues
            print(f"Warning: Unable to query department budgets: {e}")
            db.session.rollback()  # Ensure clean session state
            budgets = []
            total_spent = 0.0
            total_allocated = 0.0

        # include last transaction timestamp for UI
        try:
            last_tx = MunicipalityBudgetTransaction.query.filter_by(municipality_id=municipality.id).order_by(MunicipalityBudgetTransaction.created_at.desc()).first()
            last_updated_ts = last_tx.created_at.isoformat() if last_tx else None
        except Exception:
            db.session.rollback()
            last_updated_ts = None

        return {
            "total_budget": municipality.overall_budget,
            "total_allocated": total_allocated,
            "total_budget_last_updated": last_updated_ts
        }, 200


@blp.route('/budget/analytics')
class MayorBudgetAnalytics(MethodView):
    """Get budget analytics"""
    
    @jwt_required()
    def get(self):
        """Get detailed budget analytics and insights"""
        official = _require_mayor()
        
        budgets = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()
        
        # Calculate cost per resolved incident by department
        dept_costs = {}
        for budget in budgets:
            dept_key = budget.department_head.department_key if budget.department_head else None
            if dept_key:
                # Count resolved reports for this department
                resolved_count = Report.query.join(Category).filter(
                    Report.municipality_id == official.work_municipality_id,
                    Report.status == ReportStatus.RESOLVED,
                    Category.department_key == dept_key
                ).count()
                
                cost_per_incident = (budget.spent_budget / resolved_count) if resolved_count > 0 else 0
                
                dept_costs[dept_key.value] = {
                    "department": dept_key.value,
                    "spent": budget.spent_budget,
                    "resolved_incidents": resolved_count,
                    "cost_per_incident": round(cost_per_incident, 2),
                    "efficiency_score": round((resolved_count / budget.spent_budget * 1000) if budget.spent_budget > 0 else 0, 2)
                }
        
        return {
            "department_efficiency": list(dept_costs.values()),
            "total_efficiency": {
                "total_spent": sum(b.spent_budget for b in budgets),
                "total_resolved": sum(d["resolved_incidents"] for d in dept_costs.values()),
                "avg_cost_per_incident": round(sum(b.spent_budget for b in budgets) / sum(d["resolved_incidents"] for d in dept_costs.values()) if sum(d["resolved_incidents"] for d in dept_costs.values()) > 0 else 0, 2)
            },
            "alerts": [
                {
                    "department": b.department_head.department_key.value if b.department_head else "unknown",
                    "alert_level": "critical" if b.budget_usage_percentage > 90 else "warning",
                    "usage_percentage": round(b.budget_usage_percentage, 2),
                    "remaining": b.remaining_budget,
                    "message": f"Budget {round(b.budget_usage_percentage, 0)}% depleted"
                }
                for b in budgets if b.budget_usage_percentage > 75
            ]
        }


@blp.route('/budget/history')
class MayorBudgetHistory(MethodView):
    """Get budget operation history"""
    
    @jwt_required()
    def get(self):
        """Get history of all budget operations"""
        official = _require_mayor()
        
        history = []
        
        # Get municipality budget transactions
        try:
            muni_txs = MunicipalityBudgetTransaction.query.filter_by(
                municipality_id=official.work_municipality_id
            ).order_by(MunicipalityBudgetTransaction.created_at.desc()).limit(50).all()
            
            for tx in muni_txs:
                history.append({
                    'id': tx.id,
                    'type': 'municipality_budget',
                    'amount': tx.amount,
                    'created_at': tx.created_at.isoformat(),
                    'note': tx.note,
                    'created_by': tx.created_by.full_name if tx.created_by else None
                })
        except Exception as e:
            print(f"Error getting municipality transactions: {e}")
        
        # Get department budget transactions
        try:
            dept_txs = DepartmentBudgetTransaction.query.filter_by(
                municipality_id=official.work_municipality_id
            ).order_by(DepartmentBudgetTransaction.created_at.desc()).limit(50).all()
            
            for tx in dept_txs:
                dept_name = 'Unknown Department'
                if tx.department_budget and tx.department_budget.department_head:
                    dept_name = tx.department_budget.department_head.department_key.value

                # Classify the transaction: positive amounts are allocations, negative may be incident spend or manual spend
                tx_type = 'department_allocation' if (tx.amount or 0) > 0 else 'department_spent'
                if tx.note and 'Incident' in tx.note:
                    tx_type = 'incident_spent'

                history.append({
                    'id': f"dept_{tx.id}",
                    'type': tx_type,
                    'amount': tx.amount,
                    'department': dept_name,
                    'department_name': dept_name,
                    'created_at': tx.created_at.isoformat(),
                    'note': tx.note,
                    'created_by': tx.created_by.full_name if tx.created_by else None
                })
        except Exception as e:
            print(f"Error getting department transactions: {e}")
        
        # Sort all history by date descending
        history.sort(key=lambda x: x['created_at'], reverse=True)
        
        return history[:50]  # Return latest 50 operations


@blp.route('/budget/analytics/timeseries')
class MayorBudgetTimeseries(MethodView):
    """Return monthly timeseries for remaining budget (approximation using quarterly spent splits)"""

    @jwt_required()
    def get(self):
        """Query params: start=YYYY-MM-DD, end=YYYY-MM-DD, department=dept_key

        Returns: { labels: [...], data: [...] } where data is remaining budget for each month
        """
        official = _require_mayor()
        start_str = request.args.get('start')
        end_str = request.args.get('end')
        dept = request.args.get('department')

        now = datetime.utcnow()
        try:
            if start_str:
                start_dt = datetime.fromisoformat(start_str)
            else:
                start_dt = now - timedelta(days=365)
            if end_str:
                end_dt = datetime.fromisoformat(end_str)
            else:
                end_dt = now
        except Exception:
            abort(400, message="Invalid date format; use YYYY-MM-DD")

        # normalize to first of month
        start_dt = start_dt.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        end_dt = end_dt.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        # Build month list
        months = []
        cur = start_dt
        while cur <= end_dt:
            months.append(cur)
            # next month
            year = cur.year + (cur.month // 12)
            month = (cur.month % 12) + 1
            cur = cur.replace(year=year, month=month)

        # Load budgets for the current fiscal year(s) available
        budgets = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()

        # Optionally filter by department
        if dept:
            budgets = [b for b in budgets if (b.department_head and getattr(b.department_head, 'department_key', None) and getattr(b.department_head.department_key, 'value', None) == dept) or str(getattr(b, 'department', '')) == dept]

        # For each month approximate spent by splitting quarterly spent across 3 months
        monthly_spent = []
        for m in months:
            mon = m.month
            # determine quarter index
            q = (mon - 1) // 3 + 1
            q_field = f"q{q}_spent"
            month_spent_total = 0.0
            for b in budgets:
                q_spent = getattr(b, q_field, 0) or 0
                month_spent_total += (q_spent / 3.0)
            monthly_spent.append(month_spent_total)

        # cumulative spent and remaining
        cumulative = 0.0
        municipality = Municipality.query.get(official.work_municipality_id)
        overall = getattr(municipality, 'overall_budget', None) or 0.0
        labels = [m.strftime('%b %Y') for m in months]
        data = []
        for ms in monthly_spent:
            cumulative += ms
            remaining = (overall or 0.0) - cumulative
            data.append(round(remaining, 2))

        return { 'labels': labels, 'data': data }


@blp.route('/budget/departments/<string:dept_key>')
class MayorBudgetUpdate(MethodView):
    """Update budget for a department"""
    
    @jwt_required()
    def put(self, dept_key):
        """Update budget allocation for a department
        
        Request body:
        {
            "allocated_budget": 500000,
            "q1_allocated": 125000,
            "q2_allocated": 125000,
            "q3_allocated": 125000,
            "q4_allocated": 125000,
            "notes": "Annual budget allocation"
        }
        """
        official = _require_mayor()
        data = request.get_json()
        
        if not data or 'allocated_budget' not in data:
            abort(400, message="allocated_budget is required")
        
        # Try to interpret dept_key as enum, but allow plain strings so we can allocate even if no head exists
        try:
            dept_enum = DepartmentKey(dept_key)
        except Exception:
            dept_enum = None

        # Find department head for this department (may be None)
        dept_head = None
        if dept_enum is not None:
            dept_head = MunicipalityOfficial.query.filter_by(
                work_municipality_id=official.work_municipality_id,
                department_key=dept_enum,
                role=OfficialRole.DEPT_HEAD
            ).first()

        # Get or create budget for current fiscal year
        current_year = datetime.utcnow().year
        if dept_head:
            budget = DepartmentBudget.query.filter_by(
                municipality_id=official.work_municipality_id,
                department_head_id=dept_head.id,
                fiscal_year=current_year
            ).first()
        else:
            # try to find by department_key column if present, fallback to no-head lookup
            budget = DepartmentBudget.query.filter_by(
                municipality_id=official.work_municipality_id,
                fiscal_year=current_year,
                department_key=dept_key
            ).first()

        if not budget:
            budget = DepartmentBudget(
                municipality_id=official.work_municipality_id,
                department_head_id=(dept_head.id if dept_head else None),
                fiscal_year=current_year,
                allocated_budget=0,
                spent_budget=0,
                department_key=dept_key
            )
            db.session.add(budget)
        
        # Update budget
        budget.allocated_budget = data['allocated_budget']
        budget.q1_allocated = data.get('q1_allocated', 0)
        budget.q2_allocated = data.get('q2_allocated', 0)
        budget.q3_allocated = data.get('q3_allocated', 0)
        budget.q4_allocated = data.get('q4_allocated', 0)
        budget.notes = data.get('notes')
        budget.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return {
            "message": "Budget updated successfully",
            "department": dept_key,
            "allocated_budget": budget.allocated_budget,
            "remaining_budget": budget.remaining_budget
        }, 200



@blp.route('/budget/departments/<string:dept_key>/increment')
class MayorBudgetIncrement(MethodView):
    """Increment (add/subtract) allocated budget for a department"""

    @jwt_required()
    def post(self, dept_key):
        """Increment the department allocated budget.

        Request body: { "amount": 5000 }
        """
        official = _require_mayor()
        data = request.get_json() or {}
        try:
            amount = float(data.get('amount', 0))
        except Exception:
            abort(400, message="Invalid amount")

        if amount == 0:
            abort(400, message="amount must be non-zero")

        try:
            dept_enum = DepartmentKey(dept_key)
        except ValueError:
            abort(400, message=f"Invalid department key: {dept_key}")

        # Find department head for this department (optional)
        dept_head = MunicipalityOfficial.query.filter_by(
            work_municipality_id=official.work_municipality_id,
            department_key=dept_enum,
            role=OfficialRole.DEPT_HEAD
        ).first()

        # Allow department budget creation even without a department head
        # if not dept_head:
        #     abort(404, message=f"No department head found for {dept_key}")

        # Get or create budget for current fiscal year - use department_head_id for existing schema
        current_year = datetime.utcnow().year
        budget = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            department_head_id=(dept_head.id if dept_head else None),
            fiscal_year=current_year,
            is_active=True
        ).first()
        
        print(f"DEBUG: Looking for department budget - municipality: {official.work_municipality_id}, dept_head_id: {dept_head.id if dept_head else None}, dept_key: {dept_key}, year: {current_year}")

        if not budget:
            if not dept_head:
                abort(400, message=f"No department head found for {dept_key} - cannot create budget")
            print(f"DEBUG: Creating new department budget for {dept_key} with department_head_id: {dept_head.id}")
            budget = DepartmentBudget(
                municipality_id=official.work_municipality_id,
                department_head_id=dept_head.id,
                fiscal_year=current_year,
                allocated_budget=0,
                spent_budget=0,
                is_active=True
            )
            db.session.add(budget)
            print(f"DEBUG: Added new department budget to session for {dept_key}")
        else:
            print(f"DEBUG: Found existing department budget: {budget.id} with allocated: {budget.allocated_budget}")

        # compute total allocated and spent by all departments
        all_budgets = DepartmentBudget.query.filter_by(municipality_id=official.work_municipality_id, is_active=True).all()
        total_allocated = sum((b.allocated_budget or 0) for b in all_budgets) 
        total_spent = sum((b.spent_budget or 0) for b in all_budgets)

        # Get municipality overall budget for validation
        municipality = Municipality.query.get(official.work_municipality_id)
        overall_budget = getattr(municipality, 'overall_budget', None) or 0.0

        # if increasing, ensure we don't exceed available budget (overall_budget - total_allocated)
        if amount > 0:
            available = overall_budget - total_allocated
            if amount > available:
                abort(400, message=f"Insufficient budget. Available: {available}, Requested: {amount}")

        # Apply increment, ensure not allowing allocated < spent
        new_allocated = (budget.allocated_budget or 0) + amount
        if new_allocated < (budget.spent_budget or 0):
            abort(400, message="Resulting allocated budget cannot be less than already spent amount")

        budget.allocated_budget = new_allocated
        budget.updated_at = datetime.utcnow()
        print(f"DEBUG: Set budget.allocated_budget to {new_allocated} for department {dept_key}")
        
        # Commit the budget changes first
        try:
            db.session.commit()
            print(f"DEBUG: Successfully committed department budget - ID: {budget.id}, allocated: {budget.allocated_budget}")
        except Exception as e:
            db.session.rollback()
            print(f"ERROR: Failed to commit department budget: {e}")
            abort(500, message="Failed to save department budget")
        
        # Verify the record exists after commit
        verify_budget = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            department_head_id=dept_head.id if dept_head else None,
            fiscal_year=current_year,
            is_active=True
        ).first()
        print(f"DEBUG: Verification - Found budget ID: {verify_budget.id if verify_budget else 'NOT FOUND'} with allocated: {verify_budget.allocated_budget if verify_budget else 'N/A'}")

        # record transaction for history
        try:
            tx = DepartmentBudgetTransaction(
                department_budget_id=budget.id,
                municipality_id=official.work_municipality_id,
                amount=amount,
                created_by_id=official.id,
                note=f"Increment via mayor endpoint"
            )
            db.session.add(tx)
            db.session.commit()
        except Exception:
            # do not block success for history logging; log silently
            db.session.rollback()

        # Recompute municipality summary
        budgets = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            is_active=True
        ).all()
        total_allocated = sum(b.allocated_budget for b in budgets)
        total_spent = sum(b.spent_budget for b in budgets)

        return {
            "department": dept_key,
            "allocated_budget": budget.allocated_budget,
            "remaining_budget": (budget.allocated_budget or 0) - (budget.spent_budget or 0),
            "summary": {
                "total_budget": overall_budget,
                "total_allocated": total_allocated
            }
        }, 200


@blp.route('/budget/departments/<string:dept_key>/alerts')
class MayorBudgetAlerts(MethodView):
    """Get budget alerts for a department"""
    
    @jwt_required()
    def get(self, dept_key):
        """Get budget alerts and warnings for a specific department"""
        official = _require_mayor()
        
        try:
            dept_enum = DepartmentKey(dept_key)
        except ValueError:
            abort(400, message=f"Invalid department key: {dept_key}")
        
        # Find department head
        dept_head = MunicipalityOfficial.query.filter_by(
            work_municipality_id=official.work_municipality_id,
            department_key=dept_enum,
            role=OfficialRole.DEPT_HEAD
        ).first()
        
        if not dept_head:
            abort(404, message=f"No department head found for {dept_key}")
        
        # Get budget
        current_year = datetime.utcnow().year
        budget = DepartmentBudget.query.filter_by(
            municipality_id=official.work_municipality_id,
            department_head_id=dept_head.id,
            fiscal_year=current_year
        ).first()
        
        if not budget:
            return {"alerts": [], "message": "No budget allocated yet"}
        
        alerts = []
        
        # Check overall budget status
        if budget.budget_usage_percentage > 90:
            alerts.append({
                "level": "critical",
                "type": "budget_depleted",
                "message": f"Budget is {round(budget.budget_usage_percentage, 1)}% depleted",
                "remaining": budget.remaining_budget,
                "action": "Consider requesting additional budget or reducing expenses"
            })
        elif budget.budget_usage_percentage > 75:
            alerts.append({
                "level": "warning",
                "type": "budget_warning",
                "message": f"Budget usage at {round(budget.budget_usage_percentage, 1)}%",
                "remaining": budget.remaining_budget,
                "action": "Monitor spending closely"
            })
        
        # Check quarterly spending
        current_month = datetime.utcnow().month
        current_quarter = (current_month - 1) // 3 + 1
        
        quarters = [
            ("q1", budget.q1_allocated, budget.q1_spent, 1),
            ("q2", budget.q2_allocated, budget.q2_spent, 2),
            ("q3", budget.q3_allocated, budget.q3_spent, 3),
            ("q4", budget.q4_allocated, budget.q4_spent, 4)
        ]
        
        for q_name, q_allocated, q_spent, q_num in quarters:
            if q_num <= current_quarter and q_allocated > 0:
                q_usage = (q_spent / q_allocated) * 100
                if q_usage > 90:
                    alerts.append({
                        "level": "warning",
                        "type": "quarterly_overspend",
                        "message": f"Q{q_num} spending at {round(q_usage, 1)}%",
                        "quarter": q_num,
                        "allocated": q_allocated,
                        "spent": q_spent
                    })
        
        # Project budget depletion date
        if budget.spent_budget > 0 and budget.remaining_budget > 0:
            # Calculate daily burn rate based on last 30 days
            days_active = (datetime.utcnow() - budget.created_at).days or 1
            daily_burn = budget.spent_budget / days_active
            days_until_depleted = budget.remaining_budget / daily_burn if daily_burn > 0 else 999999
            
            if days_until_depleted < 30:
                depletion_date = datetime.utcnow() + timedelta(days=days_until_depleted)
                alerts.append({
                    "level": "critical",
                    "type": "budget_projection",
                    "message": f"Budget projected to run out in {int(days_until_depleted)} days",
                    "projected_date": depletion_date.isoformat(),
                    "daily_burn_rate": round(daily_burn, 2)
                })
        
        return {
            "department": dept_key,
            "alerts": alerts,
            "budget_summary": {
                "allocated": budget.allocated_budget,
                "spent": budget.spent_budget,
                "remaining": budget.remaining_budget,
                "usage_percentage": round(budget.budget_usage_percentage, 2)
            }
        }


# ============ RESOURCES MANAGEMENT (3 endpoints) ============

@blp.route('/resources')
class MayorResourcesList(MethodView):
    """List all resources inventory"""
    
    @jwt_required()
    def get(self):
        """Get all resources from master catalog with municipality inventory quantities
        
        Returns all resources with their inventory levels (0 if not set by mayor yet)
        
        Query Parameters:
        - type: Filter by resource type (garbage_truck, equipment, consumable)
        - low_stock: Show only low stock items (default: false)
        """
        official = _require_mayor()
        
        # Get ALL resources from master catalog
        query = Resource.query
        
        # Apply type filter if provided
        resource_type = request.args.get('type')
        if resource_type:
            query = query.filter(Resource.resource_type == resource_type)
        
        all_resources = query.all()
        
        # Get municipality inventories (map by resource_id)
        inventories_query = MunicipalityResourceInventory.query.filter_by(
            municipality_id=official.work_municipality_id
        ).all()
        inventories = {inv.resource_id: inv for inv in inventories_query}

        # Ensure every resource has an inventory record for this municipality (defaults to 0)
        new_invs = []
        for resource in all_resources:
            if resource.id not in inventories:
                inv = MunicipalityResourceInventory(
                    municipality_id=official.work_municipality_id,
                    resource_id=resource.id,
                    quantity_on_hand=0,
                    quantity_allocated=0,
                    quantity_available=0,
                    is_available=True
                )
                db.session.add(inv)
                new_invs.append(inv)
                inventories[resource.id] = inv

        if new_invs:
            # Persist newly-created zeroed inventory records
            db.session.commit()
        
        # Build response with all resources
        resource_list = []
        for resource in all_resources:
            inv = inventories.get(resource.id)

            # Inventory should now exist (we create missing rows above)
            qty_on_hand = inv.quantity_on_hand
            qty_allocated = inv.quantity_allocated
            qty_available = inv.quantity_available
            is_available = inv.is_available

            resource_list.append({
                "id": inv.id,
                "resource_id": resource.id,
                "name": resource.name,
                "name_fr": resource.name_fr,
                "type": resource.resource_type,
                "unit": resource.unit,
                "quantity_on_hand": qty_on_hand,
                "quantity_allocated": qty_allocated,
                "quantity_available": qty_available,
                "utilization_rate": round((qty_allocated / qty_on_hand * 100) if qty_on_hand > 0 else 0, 2),
                "is_available": is_available,
                "alert": "low_stock" if qty_on_hand > 0 and (qty_available / qty_on_hand) < 0.1 else None,
                "unit_cost": resource.unit_cost
            })
        
        # Apply low_stock filter if requested
        low_stock = request.args.get('low_stock', 'false').lower() == 'true'
        if low_stock:
            resource_list = [r for r in resource_list if r['quantity_on_hand'] > 0 and r['alert'] == 'low_stock']
        
        return {
            "resources": resource_list,
            "summary": {
                "total_resources": len(resource_list),
                "total_on_hand": sum(r['quantity_on_hand'] for r in resource_list),
                "total_allocated": sum(r['quantity_allocated'] for r in resource_list),
                "total_available": sum(r['quantity_available'] for r in resource_list),
                "low_stock_count": len([r for r in resource_list if r['alert'] == 'low_stock'])
            }
        }


@blp.route('/resources/<string:resource_id>')
class MayorResourceDetails(MethodView):
    """Get specific resource details"""
    
    @jwt_required()
    def get(self, resource_id):
        """Get detailed information about a specific resource"""
        official = _require_mayor()
        
        inventory = MunicipalityResourceInventory.query.filter_by(
            municipality_id=official.work_municipality_id,
            resource_id=resource_id
        ).join(Resource).first()
        
        if not inventory:
            abort(404, message="Resource not found in municipality inventory")
        
        # Get usage history (from incident_resource_usage if needed)
        usage_history = IncidentResourceUsage.query.filter_by(
            resource_id=resource_id
        ).join(Report).filter(
            Report.municipality_id == official.work_municipality_id
        ).order_by(IncidentResourceUsage.created_at.desc()).limit(10).all()
        
        return {
            "resource": {
                "id": inventory.resource_id,
                "name": inventory.resource.name if inventory.resource else "Unknown",
                "name_fr": inventory.resource.name_fr if inventory.resource else "Unknown",
                "description": inventory.resource.description if inventory.resource else "",
                "type": inventory.resource.resource_type if inventory.resource else "unknown",
                "unit": inventory.resource.unit if inventory.resource else "unit",
                "unit_cost": inventory.resource.unit_cost if inventory.resource else 0,
                "is_vehicle": inventory.resource.is_vehicle if inventory.resource else False
            },
            "inventory": {
                "quantity_on_hand": inventory.quantity_on_hand,
                "quantity_allocated": inventory.quantity_allocated,
                "quantity_available": inventory.quantity_available,
                "utilization_rate": round((inventory.quantity_allocated / inventory.quantity_on_hand * 100) if inventory.quantity_on_hand > 0 else 0, 2),
                "is_available": inventory.is_available,
                "notes": inventory.notes
            },
            "usage_history": [
                {
                    "report_id": usage.report_id,
                    "quantity_used": usage.quantity_used,
                    "used_at": usage.created_at.isoformat()
                }
                for usage in usage_history
            ],
            "alerts": [alert for alert in [
                {"level": "critical", "message": "Resource depleted"} if inventory.quantity_available == 0
                else {"level": "warning", "message": "Low stock"} if inventory.quantity_on_hand > 0 and (inventory.quantity_available / inventory.quantity_on_hand) < 0.1
                else None
            ] if alert is not None]
        }
    
    @jwt_required()
    def put(self, resource_id):
        """Update resource inventory levels
        
        Request body:
        {
            "quantity_on_hand": 100,
            "notes": "Initial stock set by mayor"
        }
        """
        official = _require_mayor()
        data = request.get_json()
        
        if not data or 'quantity_on_hand' not in data:
            abort(400, message="quantity_on_hand is required")
        
        inventory = MunicipalityResourceInventory.query.filter_by(
            municipality_id=official.work_municipality_id,
            resource_id=resource_id
        ).first()

        # If no inventory exists yet for this municipality/resource, create a zeroed record
        if not inventory:
            inventory = MunicipalityResourceInventory(
                municipality_id=official.work_municipality_id,
                resource_id=resource_id,
                quantity_on_hand=0,
                quantity_allocated=0,
                quantity_available=0,
                is_available=True,
                last_updated_by=official.id
            )
            db.session.add(inventory)
            # ensure inventory has an id/created row for subsequent updates
            db.session.flush()

        # Update quantities
        new_quantity = int(data['quantity_on_hand'])
        inventory.quantity_on_hand = new_quantity
        # Recompute available (never negative)
        inventory.quantity_available = max(0, new_quantity - (inventory.quantity_allocated or 0))
        inventory.notes = data.get('notes', inventory.notes)
        inventory.last_updated_by = official.id
        inventory.updated_at = datetime.utcnow()

        db.session.commit()
        
        return {
            "message": "Resource inventory updated successfully",
            "resource_id": resource_id,
            "quantity_on_hand": inventory.quantity_on_hand,
            "quantity_available": inventory.quantity_available
        }, 200


@blp.route('/resources/allocate')
class MayorResourceAllocate(MethodView):
    """Allocate resources to an incident"""
    
    @jwt_required()
    def post(self):
        """Allocate resources to a specific incident/report
        
        Uses predefined resource requirements from incident category.
        Can be overridden with manual resource list.
        
        Request body:
        {
            "case_id": "INC-2026-001",
            "use_defaults": true,  // Use category requirements (default: true)
            "resources": [  // Optional: manual override
                {"resource_id": "uuid-1", "quantity": 2},
                {"resource_id": "uuid-2", "quantity": 5}
            ]
        }
        """
        official = _require_mayor()
        data = request.get_json()
        
        if not data or 'case_id' not in data:
            abort(400, message="case_id is required")
        
        case_id = data['case_id']
        
        # Verify report exists and belongs to municipality
        report = Report.query.filter_by(
            case_id=case_id,
            municipality_id=official.work_municipality_id
        ).first()
        
        if not report:
            abort(404, message="Report not found")
        
        # Determine which resources to allocate
        use_defaults = data.get('use_defaults', True)
        resources_to_allocate = []
        
        if use_defaults and report.category_id:
            # Get predefined requirements for this category
            from models.incident_category_resource_requirement import IncidentCategoryResourceRequirement
            requirements = IncidentCategoryResourceRequirement.query.filter_by(
                category_id=report.category_id
            ).all()
            
            resources_to_allocate = [
                {"resource_id": req.resource_id, "quantity": req.default_quantity}
                for req in requirements if req.is_required
            ]
        
        # Override with manual resources if provided
        if 'resources' in data and data['resources']:
            resources_to_allocate = data['resources']
        
        if not resources_to_allocate:
            abort(400, message="No resources to allocate. Provide 'resources' array or ensure category has requirements.")
        
        allocated = []
        errors = []
        
        for resource_alloc in resources_to_allocate:
            resource_id = resource_alloc.get('resource_id')
            quantity = resource_alloc.get('quantity', 0)
            
            if not resource_id or quantity <= 0:
                errors.append({"resource_id": resource_id, "error": "Invalid quantity"})
                continue
            
            # Get inventory
            inventory = MunicipalityResourceInventory.query.filter_by(
                municipality_id=official.work_municipality_id,
                resource_id=resource_id
            ).first()
            
            if not inventory:
                errors.append({"resource_id": resource_id, "error": "Resource inventory not found"})
                continue
            
            if inventory.quantity_available < quantity:
                errors.append({
                    "resource_id": resource_id,
                    "resource_name": inventory.resource.name if inventory.resource else "Unknown",
                    "error": f"Insufficient quantity (available: {inventory.quantity_available}, requested: {quantity})"
                })
                continue
            
            # Allocate resource
            inventory.quantity_allocated += quantity
            inventory.quantity_available -= quantity
            
            # Create usage record
            usage = IncidentResourceUsage(
                report_id=case_id,
                resource_id=resource_id,
                quantity_used=quantity,
                allocated_by_official_id=official.id
            )
            db.session.add(usage)
            
            allocated.append({
                "resource_id": resource_id,
                "resource_name": inventory.resource.name if inventory.resource else "Unknown",
                "quantity": quantity
            })
        
        db.session.commit()
        
        return {
            "message": "Resources allocated successfully",
            "case_id": case_id,
            "allocated": allocated,
            "errors": errors
        }, 200 if not errors else 207


# ============ REQUESTS APPROVAL (3 endpoints) ============

@blp.route('/requests')
class MayorRequestsList(MethodView):
    """List all pending requests"""
    
    @jwt_required()
    def get(self):
        """Get all requests for approval
        
        Query Parameters:
        - status: Filter by status (pending, approved, denied)
        - type: Filter by type (resource, maintenance, budget)
        - department: Filter by department key
        """
        official = _require_mayor()
        
        query = ResourceRequest.query.filter_by(
            municipality_id=official.work_municipality_id
        )
        
        # Apply filters
        status = request.args.get('status', 'pending')
        if status:
            try:
                query = query.filter_by(status=RequestStatus(status))
            except ValueError:
                pass
        
        request_type = request.args.get('type')
        if request_type:
            try:
                query = query.filter_by(request_type=ResourceRequestType(request_type))
            except ValueError:
                pass
        
        department = request.args.get('department')
        if department:
            try:
                query = query.filter_by(department_key=DepartmentKey(department))
            except ValueError:
                pass
        
        requests = query.order_by(ResourceRequest.created_at.desc()).all()
        
        return {
            "requests": [
                {
                    "id": req.id,
                    "type": req.request_type.value,
                    "department": req.department_key.value if req.department_key else "unknown",
                    "department_head": req.department_head.full_name if req.department_head else "Unknown",
                    "status": req.status.value,
                    "resource_id": req.resource_id,
                    "resource_name": req.resource.name if req.resource else None,
                    "requested_quantity": req.requested_quantity,
                    "requested_budget_amount": req.requested_budget_amount,
                    "budget_justification": req.budget_justification,
                    "maintenance_description": req.maintenance_description,
                    "estimated_cost": req.estimated_cost,
                    "description": req.description,
                    "created_at": req.created_at.isoformat(),
                    "approved_at": req.approved_at.isoformat() if req.approved_at else None
                }
                for req in requests
            ],
            "summary": {
                "total": len(requests),
                "pending": len([r for r in requests if r.status == RequestStatus.PENDING]),
                "approved": len([r for r in requests if r.status == RequestStatus.APPROVED]),
                "denied": len([r for r in requests if r.status == RequestStatus.DENIED])
            }
        }


@blp.route('/requests/<string:request_id>/approve')
class MayorApproveRequest(MethodView):
    """Approve a request"""
    
    @jwt_required()
    def post(self, request_id):
        """Approve a pending request
        
        Request body (optional):
        {
            "notes": "Approved for Q2 2026"
        }
        """
        official = _require_mayor()
        data = request.get_json() or {}
        
        req = ResourceRequest.query.filter_by(
            id=request_id,
            municipality_id=official.work_municipality_id
        ).first()
        
        if not req:
            abort(404, message="Request not found")
        
        if req.status != RequestStatus.PENDING:
            abort(400, message=f"Request is already {req.status.value}")
        
        # Approve request
        req.status = RequestStatus.APPROVED
        req.approved_by = official.id
        req.approval_notes = data.get('notes')
        req.approved_at = datetime.utcnow()
        
        # Execute approval action based on type
        if req.request_type == ResourceRequestType.BUDGET:
            # Update department budget
            budget = DepartmentBudget.query.filter_by(
                municipality_id=official.work_municipality_id,
                department_head_id=req.department_head_id,
                fiscal_year=datetime.utcnow().year
            ).first()
            
            if budget and req.requested_budget_amount:
                budget.allocated_budget += req.requested_budget_amount
                budget.updated_at = datetime.utcnow()
        
        elif req.request_type == ResourceRequestType.RESOURCE:
            # Consume resources from inventory when approving resource requests
            if req.resource_id and req.requested_quantity:
                inventory = MunicipalityResourceInventory.query.filter_by(
                    municipality_id=official.work_municipality_id,
                    resource_id=req.resource_id
                ).first()

                if inventory:
                    # Ensure numeric values
                    if inventory.quantity_on_hand is None:
                        inventory.quantity_on_hand = 0
                    if inventory.quantity_available is None:
                        inventory.quantity_available = 0

                    # Reject approval if not enough on-hand inventory
                    if inventory.quantity_on_hand < req.requested_quantity:
                        abort(400, message="Insufficient inventory to approve request")

                    inventory.quantity_on_hand = max(0, inventory.quantity_on_hand - req.requested_quantity)
                    inventory.quantity_available = max(0, inventory.quantity_available - req.requested_quantity)
                    inventory.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return {
            "message": "Request approved successfully",
            "request_id": request_id,
            "type": req.request_type.value,
            "approved_at": req.approved_at.isoformat()
        }, 200


@blp.route('/requests/<string:request_id>/deny')
class MayorDenyRequest(MethodView):
    """Deny a request"""
    
    @jwt_required()
    def post(self, request_id):
        """Deny a pending request
        
        Request body (optional):
        {
            "notes": "Budget constraints for this quarter"
        }
        """
        official = _require_mayor()
        data = request.get_json() or {}
        
        req = ResourceRequest.query.filter_by(
            id=request_id,
            municipality_id=official.work_municipality_id
        ).first()
        
        if not req:
            abort(404, message="Request not found")
        
        if req.status != RequestStatus.PENDING:
            abort(400, message=f"Request is already {req.status.value}")
        
        # Deny request
        req.status = RequestStatus.DENIED
        req.approved_by = official.id
        req.approval_notes = data.get('notes')
        req.approved_at = datetime.utcnow()
        
        db.session.commit()
        
        return {
            "message": "Request denied",
            "request_id": request_id,
            "type": req.request_type.value,
            "denied_at": req.approved_at.isoformat()
        }, 200
