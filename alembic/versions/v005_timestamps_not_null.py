"""Backfill NULL timestamp columns and enforce NOT NULL to match ORM models."""

from alembic import op
import sqlalchemy as sa

revision = "v005"
down_revision = "v004"
branch_labels = None
depends_on = None

_TIMESTAMP_COLUMNS: tuple[tuple[str, str], ...] = (
    ("users", "created_at"),
    ("energy_transactions", "created_at"),
    ("api_keys", "created_at"),
    ("characters", "updated_at"),
    ("action_receipts", "created_at"),
    ("analytics_events", "created_at"),
    ("events", "created_at"),
)


def _backfill_nulls(connection) -> None:
    for table, column in _TIMESTAMP_COLUMNS:
        connection.execute(
            sa.text(f'UPDATE "{table}" SET "{column}" = CURRENT_TIMESTAMP WHERE "{column}" IS NULL')
        )


def _set_timestamp_nullability(*, nullable: bool) -> None:
    """Apply the timestamp constraint on both PostgreSQL and SQLite.

    SQLite has no native ``ALTER COLUMN`` support.  Alembic's batch mode
    recreates each table with the requested constraint while preserving its
    rows, indexes, and defaults.
    """
    connection = op.get_bind()
    if connection.dialect.name == "sqlite":
        for table, column in _TIMESTAMP_COLUMNS:
            with op.batch_alter_table(table) as batch_op:
                batch_op.alter_column(
                    column,
                    existing_type=sa.DateTime(),
                    nullable=nullable,
                )
        return

    for table, column in _TIMESTAMP_COLUMNS:
        op.alter_column(
            table,
            column,
            existing_type=sa.DateTime(),
            nullable=nullable,
        )


def upgrade() -> None:
    connection = op.get_bind()
    _backfill_nulls(connection)
    _set_timestamp_nullability(nullable=False)


def downgrade() -> None:
    _set_timestamp_nullability(nullable=True)
