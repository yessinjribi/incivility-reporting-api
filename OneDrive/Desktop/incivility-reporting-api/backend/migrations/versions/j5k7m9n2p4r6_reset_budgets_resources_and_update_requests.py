"""reset budgets resources and update requests

Revision ID: j5k7m9n2p4r6
Revises: h4k9m6p1l3n8
Create Date: 2026-01-01 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'j5k7m9n2p4r6'
down_revision = 'h4k9m6p1l3n8'
branch_labels = None
depends_on = None


def upgrade():
    # 1. Drop all foreign key constraints that reference municipal_resources
    op.drop_constraint('resource_requests_resource_id_fkey', 'resource_requests', type_='foreignkey')
    op.drop_constraint('resource_requests_resource_id_maintenance_fkey', 'resource_requests', type_='foreignkey')
    op.drop_constraint('incident_resource_usages_resource_id_fkey', 'incident_resource_usages', type_='foreignkey')
    
    # Try to drop resource_allocations constraint if it exists
    try:
        op.drop_constraint('resource_allocations_resource_id_fkey', 'resource_allocations', type_='foreignkey')
    except:
        pass
    
    # 2. Add new column to incident_resource_usages before dropping table
    op.add_column('incident_resource_usages', sa.Column('allocated_by_official_id', sa.String(36), nullable=True))
    op.add_column('incident_resource_usages', sa.Column('report_id', sa.String(50), nullable=True))
    
    # Copy case_id to report_id
    op.execute("UPDATE incident_resource_usages SET report_id = case_id WHERE report_id IS NULL")
    
    # Drop old case_id column
    op.drop_column('incident_resource_usages', 'case_id')
    
    # Create foreign key for allocated_by_official_id
    op.create_foreign_key(
        'incident_resource_usages_allocated_by_fkey',
        'incident_resource_usages', 'municipality_officials',
        ['allocated_by_official_id'], ['id'],
        ondelete='SET NULL'
    )
    
    # 3. Now drop municipal_resources table
    op.drop_table('municipal_resources')
    
    # 4. Update resource_requests table to support budget requests
    # Add new columns for budget requests
    op.add_column('resource_requests', sa.Column('department_key', sa.String(50), nullable=True))
    op.add_column('resource_requests', sa.Column('requested_budget_amount', sa.Float(), nullable=True))
    op.add_column('resource_requests', sa.Column('budget_justification', sa.Text(), nullable=True))
    
    # 5. Create new foreign key constraints pointing to resources table
    op.create_foreign_key(
        'resource_requests_resource_id_fkey',
        'resource_requests', 'resources',
        ['resource_id'], ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'resource_requests_resource_id_maintenance_fkey',
        'resource_requests', 'resources',
        ['resource_id_maintenance'], ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'incident_resource_usages_resource_id_fkey',
        'incident_resource_usages', 'resources',
        ['resource_id'], ['id'],
        ondelete='CASCADE'
    )
    
    # Try to create resource_allocations FK if table exists
    try:
        op.create_foreign_key(
            'resource_allocations_resource_id_fkey',
            'resource_allocations', 'resources',
            ['resource_id'], ['id'],
            ondelete='CASCADE'
        )
    except:
        pass
    
    # 6. Reset all department budgets to 0
    op.execute("""
        UPDATE department_budgets 
        SET allocated_budget = 0,
            spent_budget = 0,
            q1_allocated = 0,
            q1_spent = 0,
            q2_allocated = 0,
            q2_spent = 0,
            q3_allocated = 0,
            q3_spent = 0,
            q4_allocated = 0,
            q4_spent = 0
    """)
    
    # 7. Reset all municipality resource inventories to 0
    op.execute("""
        UPDATE municipality_resource_inventories 
        SET quantity_on_hand = 0,
            quantity_allocated = 0,
            quantity_available = 0
    """)
    
    print("✅ Migration completed:")
    print("  - Dropped municipal_resources table")
    print("  - Updated resource_requests table for budget requests")
    print("  - Reset all department budgets to 0")
    print("  - Reset all resource inventories to 0")


def downgrade():
    # Recreate municipal_resources table
    op.create_table('municipal_resources',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('municipality_id', sa.String(36), sa.ForeignKey('municipalities.id'), nullable=False),
        sa.Column('name', sa.String(120), nullable=False),
        sa.Column('description', sa.String(255), nullable=True),
        sa.Column('resource_type', sa.String(50), nullable=False),
        sa.Column('quantity', sa.Integer(), default=1, nullable=False),
        sa.Column('unit', sa.String(50), default='unit'),
        sa.Column('unit_cost', sa.Float(), nullable=False),
        sa.Column('registration_number', sa.String(50), nullable=True),
        sa.Column('vehicle_model', sa.String(120), nullable=True),
        sa.Column('purchase_date', sa.Date(), nullable=True),
        sa.Column('mileage', sa.Integer(), default=0),
        sa.Column('depreciation_rate', sa.Float(), default=0.15),
        sa.Column('current_value', sa.Float(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('last_maintenance_date', sa.DateTime(), nullable=True),
        sa.Column('next_maintenance_due', sa.DateTime(), nullable=True),
        sa.Column('maintenance_interval_km', sa.Integer(), default=10000),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False)
    )
    
    # Drop new columns from resource_requests
    op.drop_column('resource_requests', 'budget_justification')
    op.drop_column('resource_requests', 'requested_budget_amount')
    op.drop_column('resource_requests', 'department_key')
    
    # Restore old foreign key constraints
    op.drop_constraint('resource_requests_resource_id_fkey', 'resource_requests', type_='foreignkey')
    op.drop_constraint('resource_requests_resource_id_maintenance_fkey', 'resource_requests', type_='foreignkey')
    
    op.create_foreign_key(
        'resource_requests_resource_id_fkey',
        'resource_requests', 'municipal_resources',
        ['resource_id'], ['id']
    )
    op.create_foreign_key(
        'resource_requests_resource_id_maintenance_fkey',
        'resource_requests', 'municipal_resources',
        ['resource_id_maintenance'], ['id']
    )
