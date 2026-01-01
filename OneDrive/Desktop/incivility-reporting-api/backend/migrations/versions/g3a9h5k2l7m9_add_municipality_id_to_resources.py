"""add municipality_id to municipal resources

Revision ID: g3a9h5k2l7m9
Revises: merge
Create Date: 2024-01-15 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'g3a9h5k2l7m9'
down_revision = 'merge'
branch_labels = None
depends_on = None


def upgrade():
    # Add municipality_id column to municipal_resources
    op.add_column('municipal_resources', sa.Column('municipality_id', sa.String(36), nullable=True))
    
    # Create foreign key constraint
    op.create_foreign_key(
        'fk_municipal_resources_municipality_id',
        'municipal_resources',
        'municipalities',
        ['municipality_id'],
        ['id']
    )
    
    # Make municipality_id NOT NULL (requires updating existing records first)
    # In production, you would handle existing records appropriately
    op.alter_column('municipal_resources', 'municipality_id', nullable=False)


def downgrade():
    # Drop foreign key and column
    op.drop_constraint('fk_municipal_resources_municipality_id', 'municipal_resources', type_='foreignkey')
    op.drop_column('municipal_resources', 'municipality_id')
