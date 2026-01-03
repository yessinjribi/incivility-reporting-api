"""add citizen verification code fields

Revision ID: k1l2m3n4o5p6
Revises: j5k7m9n2p4r6
Create Date: 2026-01-03 10:15:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'k1l2m3n4o5p6'
down_revision = 'j5k7m9n2p4r6'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('citizens', sa.Column('email_verification_code', sa.String(length=6), nullable=True))
    op.add_column('citizens', sa.Column('verification_expires_at', sa.DateTime(), nullable=True))
    op.add_column(
        'citizens',
        sa.Column('verification_resend_count', sa.Integer(), nullable=False, server_default='0')
    )
    op.add_column(
        'citizens',
        sa.Column('preferred_language', sa.String(length=5), nullable=False, server_default='fr')
    )
    op.execute("UPDATE citizens SET preferred_language = COALESCE(preferred_language, 'fr')")
    op.execute("UPDATE citizens SET verification_resend_count = COALESCE(verification_resend_count, 0)")
    op.alter_column('citizens', 'verification_resend_count', server_default=None)
    op.alter_column('citizens', 'preferred_language', server_default=None)


def downgrade():
    op.drop_column('citizens', 'preferred_language')
    op.drop_column('citizens', 'verification_resend_count')
    op.drop_column('citizens', 'verification_expires_at')
    op.drop_column('citizens', 'email_verification_code')
