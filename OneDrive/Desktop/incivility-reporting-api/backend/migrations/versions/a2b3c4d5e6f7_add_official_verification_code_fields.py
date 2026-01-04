"""Add email verification code fields for municipality_officials

Revision ID: a2b3c4d5e6f7
Revises: 1d854144d67c
Create Date: 2026-01-04 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'a2b3c4d5e6f7'
down_revision = '1d854144d67c'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('municipality_officials', schema=None) as batch_op:
        batch_op.add_column(sa.Column('email_verification_code', sa.String(length=32), nullable=True))
        batch_op.add_column(sa.Column('verification_expires_at', sa.DateTime(), nullable=True))
        batch_op.add_column(sa.Column('verification_resend_count', sa.Integer(), nullable=True, server_default='0'))


def downgrade():
    with op.batch_alter_table('municipality_officials', schema=None) as batch_op:
        batch_op.drop_column('verification_resend_count')
        batch_op.drop_column('verification_expires_at')
        batch_op.drop_column('email_verification_code')
