"""add_standard_resolution_cost_to_incident_categories

Revision ID: a6740cdaab1d
Revises: 4ee5cd5a5079
Create Date: 2026-01-07 14:31:14.788720

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a6740cdaab1d'
down_revision = '4ee5cd5a5079'
branch_labels = None
depends_on = None


def upgrade():
    # Add standard_resolution_cost column to incident_categories
    op.add_column('incident_categories', sa.Column('standard_resolution_cost', sa.Float(), nullable=True))
    
    # Set default values based on category type (reasonable estimates in TND)
    conn = op.get_bind()
    conn.execute(sa.text("""
        UPDATE incident_categories 
        SET standard_resolution_cost = CASE 
            WHEN LOWER(category) LIKE '%poubelle%' OR LOWER(category) LIKE '%garbage%' THEN 150.0
            WHEN LOWER(category) LIKE '%nid%' OR LOWER(category) LIKE '%pothole%' THEN 200.0
            WHEN LOWER(category) LIKE '%graffiti%' THEN 100.0
            WHEN LOWER(category) LIKE '%eclairage%' OR LOWER(category) LIKE '%light%' THEN 180.0
            WHEN LOWER(category) LIKE '%arbre%' OR LOWER(category) LIKE '%tree%' THEN 250.0
            WHEN LOWER(category) LIKE '%eau%' OR LOWER(category) LIKE '%water%' THEN 220.0
            WHEN LOWER(category) LIKE '%signalisation%' OR LOWER(category) LIKE '%sign%' THEN 160.0
            ELSE 150.0
        END
        WHERE standard_resolution_cost IS NULL
    """))


def downgrade():
    op.drop_column('incident_categories', 'standard_resolution_cost')
