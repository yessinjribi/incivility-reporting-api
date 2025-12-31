"""merge multiple heads

Revision ID: merge
Revises: f2a7ff1042b1, eab902c5fc51
Create Date: 2025-12-31 08:30:06.363680

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'merge'
down_revision = ('f2a7ff1042b1', 'eab902c5fc51')
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
