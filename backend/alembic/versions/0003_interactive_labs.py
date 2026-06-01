"""add interactive labs

Revision ID: 0003_interactive_labs
Revises: 0002_lms_platform
Create Date: 2026-05-18
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "0003_interactive_labs"
down_revision: str | None = "0002_lms_platform"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    lab_difficulty = sa.Enum("BEGINNER", "INTERMEDIATE", "ADVANCED", name="labdifficulty")
    lab_access_level = sa.Enum("FREE", "COURSE_LOCKED", "PREMIUM", name="labaccesslevel")
    lab_progress_status = sa.Enum("NOT_STARTED", "IN_PROGRESS", "COMPLETED", name="labprogressstatus")
    for enum in [lab_difficulty, lab_access_level, lab_progress_status]:
        enum.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "labs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=220), nullable=False),
        sa.Column("short_description", sa.String(length=280), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column("category", sa.String(length=120), nullable=False),
        sa.Column("difficulty", lab_difficulty, nullable=False),
        sa.Column("access_level", lab_access_level, nullable=False),
        sa.Column("linked_course_id", sa.Integer(), nullable=True),
        sa.Column("estimated_minutes", sa.Integer(), nullable=False),
        sa.Column("thumbnail_url", sa.String(length=500), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["linked_course_id"], ["courses.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_labs_slug", "labs", ["slug"], unique=True)
    op.create_index("ix_labs_title", "labs", ["title"], unique=False)
    op.create_index("ix_labs_category", "labs", ["category"], unique=False)
    op.create_index("ix_labs_access_level", "labs", ["access_level"], unique=False)
    op.create_index("ix_labs_difficulty", "labs", ["difficulty"], unique=False)
    op.create_index("ix_labs_is_published", "labs", ["is_published"], unique=False)
    op.create_index("ix_labs_linked_course_id", "labs", ["linked_course_id"], unique=False)
    op.create_index("ix_labs_order_index", "labs", ["order_index"], unique=False)

    op.create_table(
        "lab_progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("lab_id", sa.Integer(), nullable=False),
        sa.Column("status", lab_progress_status, nullable=False),
        sa.Column("progress_percentage", sa.Integer(), nullable=False),
        sa.Column("last_state_json", sa.JSON(), nullable=True),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["lab_id"], ["labs.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "lab_id", name="uq_lab_progress_user_lab"),
    )
    op.create_index("ix_lab_progress_lab_id", "lab_progress", ["lab_id"], unique=False)
    op.create_index("ix_lab_progress_status", "lab_progress", ["status"], unique=False)
    op.create_index("ix_lab_progress_user_id", "lab_progress", ["user_id"], unique=False)

    op.create_table(
        "lab_attempts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("lab_id", sa.Integer(), nullable=False),
        sa.Column("input_state_json", sa.JSON(), nullable=False),
        sa.Column("result_state_json", sa.JSON(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["lab_id"], ["labs.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lab_attempts_lab_id", "lab_attempts", ["lab_id"], unique=False)
    op.create_index("ix_lab_attempts_user_id", "lab_attempts", ["user_id"], unique=False)

    op.create_table(
        "lab_challenges",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("lab_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column("success_criteria_json", sa.JSON(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["lab_id"], ["labs.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lab_challenges_lab_id", "lab_challenges", ["lab_id"], unique=False)
    op.create_index("ix_lab_challenges_order_index", "lab_challenges", ["order_index"], unique=False)

    op.create_table(
        "lab_challenge_progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("lab_challenge_id", sa.Integer(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["lab_challenge_id"], ["lab_challenges.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "lab_challenge_id", name="uq_lab_challenge_progress_user_challenge"),
    )
    op.create_index("ix_lab_challenge_progress_completed", "lab_challenge_progress", ["completed"], unique=False)
    op.create_index("ix_lab_challenge_progress_lab_challenge_id", "lab_challenge_progress", ["lab_challenge_id"], unique=False)
    op.create_index("ix_lab_challenge_progress_user_id", "lab_challenge_progress", ["user_id"], unique=False)


def downgrade() -> None:
    for table in ["lab_challenge_progress", "lab_challenges", "lab_attempts", "lab_progress", "labs"]:
        op.drop_table(table)
    for name in ["labprogressstatus", "labaccesslevel", "labdifficulty"]:
        sa.Enum(name=name).drop(op.get_bind(), checkfirst=True)
