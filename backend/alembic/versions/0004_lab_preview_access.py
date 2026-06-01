"""add lab preview access controls

Revision ID: 0004_lab_preview_access
Revises: 0003_interactive_labs
Create Date: 2026-05-18
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "0004_lab_preview_access"
down_revision: str | None = "0003_interactive_labs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("labs", sa.Column("preview_duration_seconds", sa.Integer(), nullable=False, server_default="180"))
    op.add_column("labs", sa.Column("requires_course_unlock", sa.Boolean(), nullable=False, server_default=sa.true()))
    op.add_column("labs", sa.Column("allow_guest_preview", sa.Boolean(), nullable=False, server_default=sa.true()))
    op.create_index("ix_labs_requires_course_unlock", "labs", ["requires_course_unlock"], unique=False)
    op.create_index("ix_labs_allow_guest_preview", "labs", ["allow_guest_preview"], unique=False)

    op.add_column("lab_progress", sa.Column("preview_seconds_used", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("lab_progress", sa.Column("preview_expired", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.create_index("ix_lab_progress_preview_expired", "lab_progress", ["preview_expired"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_lab_progress_preview_expired", table_name="lab_progress")
    op.drop_column("lab_progress", "preview_expired")
    op.drop_column("lab_progress", "preview_seconds_used")

    op.drop_index("ix_labs_allow_guest_preview", table_name="labs")
    op.drop_index("ix_labs_requires_course_unlock", table_name="labs")
    op.drop_column("labs", "allow_guest_preview")
    op.drop_column("labs", "requires_course_unlock")
    op.drop_column("labs", "preview_duration_seconds")
