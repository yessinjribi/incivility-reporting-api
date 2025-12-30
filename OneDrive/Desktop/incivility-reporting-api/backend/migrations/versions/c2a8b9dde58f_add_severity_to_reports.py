"""add severity column to reports

Revision ID: c2a8b9dde58f
Revises: b5339536a4cd
Create Date: 2025-12-30 12:10:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c2a8b9dde58f'
down_revision = 'b5339536a4cd'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'reports',
        sa.Column('severity', sa.Integer(), nullable=False, server_default='3')
    )
    op.alter_column('reports', 'severity', server_default=None)


def downgrade():
    op.drop_column('reports', 'severity')
