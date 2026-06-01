"""initial RoboForge schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-04-25
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    user_role = sa.Enum("USER", "ADMIN", name="userrole")
    purchase_status = sa.Enum("CREATED", "SUCCESS", "FAILED", name="purchasestatus")
    user_role.create(op.get_bind(), checkfirst=True)
    purchase_status.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(), nullable=False),
        sa.Column("role", user_role, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "courses",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=220), nullable=False),
        sa.Column("subtitle", sa.String(length=280), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column("level", sa.String(length=80), nullable=False),
        sa.Column("domain", sa.String(length=120), nullable=False),
        sa.Column("price_inr", sa.Integer(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("thumbnail_url", sa.String(length=500), nullable=True),
        sa.Column("duration_text", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_courses_slug", "courses", ["slug"], unique=True)
    op.create_index("ix_courses_title", "courses", ["title"], unique=False)
    op.create_index("ix_courses_level", "courses", ["level"], unique=False)
    op.create_index("ix_courses_domain", "courses", ["domain"], unique=False)
    op.create_index("ix_courses_is_published", "courses", ["is_published"], unique=False)

    op.create_table(
        "modules",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_modules_course_id", "modules", ["course_id"], unique=False)
    op.create_index("ix_modules_order_index", "modules", ["order_index"], unique=False)

    op.create_table(
        "lessons",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("module_id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=220), nullable=False),
        sa.Column("content", sa.String(), nullable=False),
        sa.Column("video_url", sa.String(length=500), nullable=True),
        sa.Column("is_free_preview", sa.Boolean(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.Column("estimated_minutes", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.ForeignKeyConstraint(["module_id"], ["modules.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lessons_course_id", "lessons", ["course_id"], unique=False)
    op.create_index("ix_lessons_module_id", "lessons", ["module_id"], unique=False)
    op.create_index("ix_lessons_slug", "lessons", ["slug"], unique=False)
    op.create_index("ix_lessons_is_free_preview", "lessons", ["is_free_preview"], unique=False)
    op.create_index("ix_lessons_order_index", "lessons", ["order_index"], unique=False)

    op.create_table(
        "resources",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("lesson_id", sa.Integer(), nullable=True),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("file_url", sa.String(length=500), nullable=False),
        sa.Column("file_type", sa.String(length=50), nullable=False),
        sa.Column("is_premium", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.ForeignKeyConstraint(["lesson_id"], ["lessons.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_resources_course_id", "resources", ["course_id"], unique=False)
    op.create_index("ix_resources_lesson_id", "resources", ["lesson_id"], unique=False)
    op.create_index("ix_resources_is_premium", "resources", ["is_premium"], unique=False)

    op.create_table(
        "purchases",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("razorpay_order_id", sa.String(length=120), nullable=False),
        sa.Column("razorpay_payment_id", sa.String(length=120), nullable=True),
        sa.Column("amount_inr", sa.Integer(), nullable=False),
        sa.Column("status", purchase_status, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_purchases_user_id", "purchases", ["user_id"], unique=False)
    op.create_index("ix_purchases_course_id", "purchases", ["course_id"], unique=False)
    op.create_index("ix_purchases_razorpay_order_id", "purchases", ["razorpay_order_id"], unique=False)
    op.create_index("ix_purchases_razorpay_payment_id", "purchases", ["razorpay_payment_id"], unique=False)
    op.create_index("ix_purchases_status", "purchases", ["status"], unique=False)

    op.create_table(
        "progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("lesson_id", sa.Integer(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.ForeignKeyConstraint(["lesson_id"], ["lessons.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_progress_user_id", "progress", ["user_id"], unique=False)
    op.create_index("ix_progress_course_id", "progress", ["course_id"], unique=False)
    op.create_index("ix_progress_lesson_id", "progress", ["lesson_id"], unique=False)
    op.create_index("ix_progress_completed", "progress", ["completed"], unique=False)

    op.create_table(
        "payment_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("course_id", sa.Integer(), nullable=True),
        sa.Column("provider", sa.String(length=80), nullable=False),
        sa.Column("event_type", sa.String(length=120), nullable=False),
        sa.Column("raw_payload", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_payment_logs_user_id", "payment_logs", ["user_id"], unique=False)
    op.create_index("ix_payment_logs_course_id", "payment_logs", ["course_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_payment_logs_course_id", table_name="payment_logs")
    op.drop_index("ix_payment_logs_user_id", table_name="payment_logs")
    op.drop_table("payment_logs")
    op.drop_index("ix_progress_completed", table_name="progress")
    op.drop_index("ix_progress_lesson_id", table_name="progress")
    op.drop_index("ix_progress_course_id", table_name="progress")
    op.drop_index("ix_progress_user_id", table_name="progress")
    op.drop_table("progress")
    op.drop_index("ix_purchases_status", table_name="purchases")
    op.drop_index("ix_purchases_razorpay_payment_id", table_name="purchases")
    op.drop_index("ix_purchases_razorpay_order_id", table_name="purchases")
    op.drop_index("ix_purchases_course_id", table_name="purchases")
    op.drop_index("ix_purchases_user_id", table_name="purchases")
    op.drop_table("purchases")
    op.drop_index("ix_resources_is_premium", table_name="resources")
    op.drop_index("ix_resources_lesson_id", table_name="resources")
    op.drop_index("ix_resources_course_id", table_name="resources")
    op.drop_table("resources")
    op.drop_index("ix_lessons_order_index", table_name="lessons")
    op.drop_index("ix_lessons_is_free_preview", table_name="lessons")
    op.drop_index("ix_lessons_slug", table_name="lessons")
    op.drop_index("ix_lessons_module_id", table_name="lessons")
    op.drop_index("ix_lessons_course_id", table_name="lessons")
    op.drop_table("lessons")
    op.drop_index("ix_modules_order_index", table_name="modules")
    op.drop_index("ix_modules_course_id", table_name="modules")
    op.drop_table("modules")
    op.drop_index("ix_courses_is_published", table_name="courses")
    op.drop_index("ix_courses_domain", table_name="courses")
    op.drop_index("ix_courses_level", table_name="courses")
    op.drop_index("ix_courses_title", table_name="courses")
    op.drop_index("ix_courses_slug", table_name="courses")
    op.drop_table("courses")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    sa.Enum(name="purchasestatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="userrole").drop(op.get_bind(), checkfirst=True)
