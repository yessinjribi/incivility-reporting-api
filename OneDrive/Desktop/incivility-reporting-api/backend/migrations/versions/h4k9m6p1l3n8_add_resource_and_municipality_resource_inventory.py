"""add resource and municipality_resource_inventory tables

Revision ID: h4k9m6p1l3n8
Revises: g3a9h5k2l7m9
Create Date: 2024-01-15 11:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'h4k9m6p1l3n8'
down_revision = 'g3a9h5k2l7m9'
branch_labels = None
depends_on = None


def upgrade():
    # Create resources table (master list)
    op.create_table(
        'resources',
        sa.Column('id', sa.String(36), nullable=False),
        sa.Column('name', sa.String(120), nullable=False, unique=True),
        sa.Column('name_fr', sa.String(120), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('description_fr', sa.Text(), nullable=True),
        sa.Column('resource_type', sa.String(50), nullable=False),  # Use String instead of Enum to avoid type creation issues
        sa.Column('unit', sa.String(50), nullable=False),
        sa.Column('unit_cost', sa.Float(), nullable=False),
        sa.Column('depreciation_rate', sa.Float(), nullable=False),
        sa.Column('is_vehicle', sa.Boolean(), default=False),
        sa.Column('vehicle_capacity', sa.String(100), nullable=True),
        sa.Column('maintenance_interval_km', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create municipality_resource_inventories table
    op.create_table(
        'municipality_resource_inventories',
        sa.Column('id', sa.String(36), nullable=False),
        sa.Column('municipality_id', sa.String(36), nullable=False),
        sa.Column('resource_id', sa.String(36), nullable=False),
        sa.Column('quantity_on_hand', sa.Integer(), nullable=False),
        sa.Column('quantity_allocated', sa.Integer(), nullable=False),
        sa.Column('quantity_available', sa.Integer(), nullable=False),
        sa.Column('total_mileage', sa.Integer(), nullable=False),
        sa.Column('last_maintenance_date', sa.DateTime(), nullable=True),
        sa.Column('next_maintenance_due_km', sa.Integer(), nullable=True),
        sa.Column('is_available', sa.Boolean(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.Column('last_updated_by', sa.String(36), nullable=True),
        sa.ForeignKeyConstraint(['municipality_id'], ['municipalities.id'], ),
        sa.ForeignKeyConstraint(['resource_id'], ['resources.id'], ),
        sa.ForeignKeyConstraint(['last_updated_by'], ['municipality_officials.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('municipality_id', 'resource_id', name='uq_municipality_resource')
    )
    
    # Create indices
    op.create_index(op.f('ix_resources_name'), 'resources', ['name'], unique=True)
    op.create_index(op.f('ix_municipality_resource_inventories_municipality_id'), 'municipality_resource_inventories', ['municipality_id'])
    op.create_index(op.f('ix_municipality_resource_inventories_resource_id'), 'municipality_resource_inventories', ['resource_id'])


def downgrade():
    # Drop indices
    op.drop_index(op.f('ix_municipality_resource_inventories_resource_id'), table_name='municipality_resource_inventories')
    op.drop_index(op.f('ix_municipality_resource_inventories_municipality_id'), table_name='municipality_resource_inventories')
    op.drop_index(op.f('ix_resources_name'), table_name='resources')
    
    # Drop tables
    op.drop_table('municipality_resource_inventories')
    op.drop_table('resources')
