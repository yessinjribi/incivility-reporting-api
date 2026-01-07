"""initialize_status_history

Revision ID: init_status_history
Revises: 
Create Date: 2026-01-07 14:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from datetime import datetime
import json

# revision identifiers, used by Alembic.
revision = 'init_status_history'
down_revision = 'add_multiple_workers'
branch_labels = None
depends_on = None


def upgrade():
    """Initialize status_history for existing reports based on their current state and timestamps"""
    
    # Get connection
    conn = op.get_bind()
    
    # Get all reports that don't have status_history or have empty status_history
    result = conn.execute(sa.text("""
        SELECT case_id, created_at, status, assigned_at, resolved_at, updated_at, 
               assigned_to_official_id, resolved_by_official_id
        FROM reports
        WHERE status_history IS NULL OR status_history::text = '[]'
    """))
    
    reports = result.fetchall()
    
    for report in reports:
        case_id, created_at, status, assigned_at, resolved_at, updated_at, assigned_to_id, resolved_by_id = report
        
        history = []
        
        # Add created event
        if created_at:
            history.append({
                "action": "created",
                "type": "created",
                "from_status": None,
                "to_status": "received",
                "timestamp": created_at.isoformat()
            })
        
        # Add assigned event if there's an assignment
        if assigned_at and assigned_to_id:
            # Get worker name if possible
            worker_result = conn.execute(sa.text("""
                SELECT full_name FROM municipality_officials WHERE id = :worker_id
            """), {"worker_id": assigned_to_id})
            worker_row = worker_result.fetchone()
            worker_name = worker_row[0] if worker_row else "Unknown Worker"
            
            history.append({
                "action": "assigned",
                "type": "assigned",
                "from_status": "validated",
                "to_status": "assigned",
                "worker_name": worker_name,
                "timestamp": assigned_at.isoformat()
            })
        
        # Add in_progress event if status is in_progress
        if status == 'in_progress' and updated_at:
            history.append({
                "action": "in_progress",
                "type": "in_progress",
                "from_status": "assigned",
                "to_status": "in_progress",
                "timestamp": updated_at.isoformat()
            })
        
        # Add resolved event if there's a resolution
        if resolved_at:
            # Get resolver name if possible
            resolver_name = None
            if resolved_by_id:
                resolver_result = conn.execute(sa.text("""
                    SELECT full_name FROM municipality_officials WHERE id = :resolver_id
                """), {"resolver_id": resolved_by_id})
                resolver_row = resolver_result.fetchone()
                resolver_name = resolver_row[0] if resolver_row else None
            
            history.append({
                "action": "resolved",
                "type": "resolved",
                "from_status": "in_progress",
                "to_status": "resolved",
                "official_name": resolver_name,
                "timestamp": resolved_at.isoformat()
            })
        
        # Add archived event if status is archived
        if status == 'archived' and updated_at:
            history.append({
                "action": "archived",
                "type": "archived",
                "from_status": "resolved",
                "to_status": "archived",
                "timestamp": updated_at.isoformat()
            })
        
        # Update the report with the constructed history
        if history:
            # Use cast to avoid syntax issues with ::jsonb in parameterized queries
            conn.execute(sa.text("""
                UPDATE reports
                SET status_history = CAST(:history AS jsonb)
                WHERE case_id = :case_id
            """), {"history": json.dumps(history), "case_id": case_id})
    
    print(f"Initialized status_history for {len(reports)} reports")


def downgrade():
    """Clear status_history"""
    conn = op.get_bind()
    conn.execute(sa.text("UPDATE reports SET status_history = '[]'::jsonb"))
