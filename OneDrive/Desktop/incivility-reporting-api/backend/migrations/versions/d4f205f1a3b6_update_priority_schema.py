"""refactor report identifiers and priority score

Revision ID: d4f205f1a3b6
Revises: c2a8b9dde58f
Create Date: 2025-12-30 14:25:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd4f205f1a3b6'
down_revision = 'c2a8b9dde58f'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'reports',
        sa.Column('priority_score', sa.Float(), nullable=False, server_default='0')
    )
    op.alter_column('reports', 'priority_score', server_default=None)

    op.drop_constraint('reports_pkey', 'reports', type_='primary')
    op.drop_column('reports', 'id')
    op.create_primary_key('reports_pkey', 'reports', ['case_id'])

    op.drop_column('reports', 'impact_score')


def downgrade():
    op.add_column(
        'reports',
        sa.Column('impact_score', sa.Float(), nullable=False, server_default='1.0')
    )
    op.alter_column('reports', 'impact_score', server_default=None)

    op.drop_constraint('reports_pkey', 'reports', type_='primary')
    op.add_column(
        'reports',
        sa.Column('id', sa.String(length=36), nullable=False, server_default=sa.text("md5(random()::text || clock_timestamp()::text)::uuid"))
    )
    op.alter_column('reports', 'id', server_default=None)
    op.create_primary_key('reports_pkey', 'reports', ['id'])

    op.drop_column('reports', 'priority_score')
