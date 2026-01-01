"""add_resource_depreciation_fields_only

Revision ID: 57abc123def4
Revises: j5k7m9n2p4r6
Create Date: 2026-01-01 16:25:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '57abc123def4'
down_revision = 'j5k7m9n2p4r6'
branch_labels = None
depends_on = None


def upgrade():
    # Add the three depreciation fields to the resources table
    with op.batch_alter_table('resources', schema=None) as batch_op:
        batch_op.add_column(sa.Column('is_depreciable', sa.Boolean(), nullable=True, default=False))
        batch_op.add_column(sa.Column('usage_hours_accumulated', sa.Float(), nullable=True, default=0.0))
        batch_op.add_column(sa.Column('estimated_lifetime_hours', sa.Float(), nullable=True))


def downgrade():
    # Remove the three depreciation fields from the resources table
    with op.batch_alter_table('resources', schema=None) as batch_op:
        batch_op.drop_column('estimated_lifetime_hours')
        batch_op.drop_column('usage_hours_accumulated')
        batch_op.drop_column('is_depreciable')