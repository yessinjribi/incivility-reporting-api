"""add resolution submissions log

Revision ID: f2a7ff1042b1
Revises: d4f205f1a3b6
Create Date: 2025-12-30 15:00:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "f2a7ff1042b1"
down_revision = "d4f205f1a3b6"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "reports",
        sa.Column("resolution_submissions", sa.JSON(), nullable=False, server_default="[]")
    )
    op.alter_column("reports", "resolution_submissions", server_default=None)


def downgrade():
    op.drop_column("reports", "resolution_submissions")
