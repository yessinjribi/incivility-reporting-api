"""drop the obsolete privacy_mode column

Revision ID: b5339536a4cd
Revises: 4468a77f1c39
Create Date: 2025-12-30 12:00:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b5339536a4cd'
down_revision = '4468a77f1c39'
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if 'privacy_mode' in [col['name'] for col in inspector.get_columns('reports')]:
        op.drop_column('reports', 'privacy_mode')
    op.execute('DROP TYPE IF EXISTS privacymode')


def downgrade():
    privacymode = sa.Enum('PUBLIC', 'MUNICIPAL_ONLY', name='privacymode')
    privacymode.create(op.get_bind(), checkfirst=True)
    op.add_column('reports', sa.Column('privacy_mode', privacymode, nullable=True))
