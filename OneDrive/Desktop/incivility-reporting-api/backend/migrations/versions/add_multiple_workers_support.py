"""add multiple workers support

Revision ID: add_multiple_workers
Revises: 
Create Date: 2026-01-07

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_multiple_workers'
down_revision = '55c4e372da06'  # Latest migration ID

def upgrade():
    # Add assigned_at timestamp to reports table
    op.add_column('reports', sa.Column('assigned_at', sa.DateTime(), nullable=True))
    
    # Create junction table for many-to-many relationship between reports and workers
    op.create_table('report_workers',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('case_id', sa.String(length=50), nullable=False),
        sa.Column('worker_id', sa.String(length=36), nullable=False),
        sa.Column('assigned_at', sa.DateTime(), nullable=False),
        sa.Column('assigned_by_id', sa.String(length=36), nullable=True),
        sa.ForeignKeyConstraint(['case_id'], ['reports.case_id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['worker_id'], ['municipality_officials.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_by_id'], ['municipality_officials.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('case_id', 'worker_id', name='uq_report_worker')
    )
    
    # Migrate existing assignments to the junction table
    op.execute("""
        INSERT INTO report_workers (id, case_id, worker_id, assigned_at, assigned_by_id)
        SELECT 
            gen_random_uuid(),
            case_id,
            assigned_to_official_id,
            COALESCE(assigned_at, created_at),
            assigned_by_official_id
        FROM reports
        WHERE assigned_to_official_id IS NOT NULL
    """)


def downgrade():
    # Drop the junction table
    op.drop_table('report_workers')
    
    # Remove assigned_at column
    op.drop_column('reports', 'assigned_at')
