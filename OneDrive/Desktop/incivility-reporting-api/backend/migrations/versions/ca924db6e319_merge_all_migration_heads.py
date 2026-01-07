"""Merge all migration heads

Revision ID: ca924db6e319
Revises: 4539d96d75b5, 57abc123def4, a2b3c4d5e6f7, b6716634caab, k1l2m3n4o5p6
Create Date: 2026-01-06 08:28:17.806644

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'ca924db6e319'
down_revision = ('4539d96d75b5', '57abc123def4', 'a2b3c4d5e6f7', 'b6716634caab', 'k1l2m3n4o5p6')
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
