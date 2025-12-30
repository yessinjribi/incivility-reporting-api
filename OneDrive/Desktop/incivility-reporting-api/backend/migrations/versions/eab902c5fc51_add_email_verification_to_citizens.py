"""add email verification tracking to citizens

Revision ID: eab902c5fc51
Revises: d4f205f1a3b6
Create Date: 2025-12-30 15:45:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'eab902c5fc51'
down_revision = 'd4f205f1a3b6'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'citizens',
        sa.Column('email_verification_token', sa.String(length=64), nullable=True)
    )
    op.add_column(
        'citizens',
        sa.Column('verification_sent_at', sa.DateTime(), nullable=True)
    )
    op.create_unique_constraint(
        'uq_citizens_email_verification_token',
        'citizens',
        ['email_verification_token']
    )


def downgrade():
    op.drop_constraint('uq_citizens_email_verification_token', 'citizens', type_='unique')
    op.drop_column('citizens', 'verification_sent_at')
    op.drop_column('citizens', 'email_verification_token')
