"""Default new users to lite narrator tier (GDS01 E2)."""

from alembic import op
import sqlalchemy as sa

revision = "v004"
down_revision = "v003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        # SQLite cannot alter a column default in place. Alembic's batch
        # operation recreates the table while preserving rows and indexes.
        with op.batch_alter_table("users") as batch_op:
            batch_op.alter_column(
                "model_tier",
                existing_type=sa.String(length=16),
                server_default="lite",
            )
        return
    op.alter_column(
        "users",
        "model_tier",
        existing_type=sa.String(length=16),
        server_default="lite",
    )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        with op.batch_alter_table("users") as batch_op:
            batch_op.alter_column(
                "model_tier",
                existing_type=sa.String(length=16),
                server_default="normal",
            )
        return
    op.alter_column(
        "users",
        "model_tier",
        existing_type=sa.String(length=16),
        server_default="normal",
    )
